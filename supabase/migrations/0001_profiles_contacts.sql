-- ============================================================================
-- Saath Chalo - Migration 0001: Profiles, Split Contacts, Helpers & Rate Limit
-- Run this first in Supabase SQL Editor.
-- ============================================================================

create extension if not exists pgcrypto;

-- 1. Public campus profile (NO WhatsApp phone number stored here!)
-- Why split? Postgres RLS filters ROWS, not COLUMNS. Keeping phone numbers in
-- a separate table guarantees unauthorized callers can never read them.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null check (char_length(trim(full_name)) between 2 and 80),
  department text not null check (
    department in (
      'CIS', 'CS', 'SE', 'EE', 'ME', 'CE', 'TE', 'BC', 'IM', 'MM',
      'PP', 'CH', 'FD', 'EN', 'AP', 'AR', 'MS', 'MT', 'PE', 'EL', 'OTHER'
    )
  ),
  batch_year smallint not null check (batch_year between 2018 and 2032),
  role text not null default 'student' check (role in ('student', 'admin')),
  is_suspended boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Private WhatsApp contact table (strict least-privilege RLS)
create table if not exists public.profile_contacts (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  whatsapp_number text not null check (whatsapp_number ~ '^\+923[0-9]{9}$'),
  updated_at timestamptz not null default now()
);

-- 3. Rate limit log table (free-tier Postgres limiter, zero Redis required)
create table if not exists public.rate_limits (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  action text not null check (action in ('create_event', 'join_request', 'report')),
  created_at timestamptz not null default now()
);

create index if not exists idx_rate_limits_lookup
  on public.rate_limits (user_id, action, created_at desc);

alter table public.profiles enable row level security;
alter table public.profile_contacts enable row level security;
alter table public.rate_limits enable row level security;

-- No direct client access to rate_limits
revoke all on public.rate_limits from anon, authenticated;

-- 4. Shared updated_at trigger helper
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_profile_contacts_updated_at on public.profile_contacts;
create trigger trg_profile_contacts_updated_at
  before update on public.profile_contacts
  for each row execute function public.handle_updated_at();

-- 5. SECURITY DEFINER helpers (fixed search_path prevents hijacking & avoids RLS recursion)
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role = 'admin'
      and p.is_suspended = false
  );
$$;

create or replace function public.is_user_suspended(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((
    select p.is_suspended
    from public.profiles p
    where p.id = p_user_id
  ), false);
$$;

-- Atomic sliding-window rate limiter invoked by BEFORE INSERT triggers
create or replace function public.enforce_rate_limit(
  p_user_id uuid,
  p_action text,
  p_max_count integer,
  p_window interval
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  -- Opportunistically prune stale records older than 48 hours
  delete from public.rate_limits
  where created_at < now() - interval '48 hours';

  select count(*) into v_count
  from public.rate_limits
  where user_id = p_user_id
    and action = p_action
    and created_at >= now() - p_window;

  if v_count >= p_max_count then
    raise exception 'RATE_LIMIT_EXCEEDED:%', p_action
      using errcode = 'P0001';
  end if;

  insert into public.rate_limits (user_id, action)
  values (p_user_id, p_action);
end;
$$;

-- 6. Prevent clients from self-escalating role or unsuspending themselves
create or replace function public.protect_profile_privileged_columns()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_jwt_role text := coalesce(current_setting('request.jwt.claim.role', true), '');
begin
  if tg_op = 'INSERT' then
    -- Always copy authoritative email from auth.users when running as authenticated user
    if v_jwt_role = 'authenticated' then
      new.role := 'student';
      new.is_suspended := false;
      select u.email into new.email
      from auth.users u
      where u.id = auth.uid();
    end if;
    return new;
  end if;

  if tg_op = 'UPDATE' and v_jwt_role = 'authenticated' and not public.is_admin() then
    new.role := old.role;
    new.is_suspended := old.is_suspended;
    new.email := old.email;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_protect_profile_cols on public.profiles;
create trigger trg_protect_profile_cols
  before insert or update on public.profiles
  for each row execute function public.protect_profile_privileged_columns();

-- 7. Baseline RLS policies for profiles & profile_contacts
drop policy if exists "profiles_select_authenticated" on public.profiles;
create policy "profiles_select_authenticated"
  on public.profiles
  for select
  to authenticated
  using (
    auth.uid() = id
    or public.is_admin()
    or is_suspended = false
  );

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles
  for insert
  to authenticated
  with check (auth.uid() = id);

drop policy if exists "profiles_update_own_or_admin" on public.profiles;
create policy "profiles_update_own_or_admin"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id or public.is_admin())
  with check (auth.uid() = id or public.is_admin());

-- Contacts: in Step 1 only the owner can view/edit their own WhatsApp number.
-- Step 3 widens SELECT strictly to poster <-> accepted member pairs.
drop policy if exists "contacts_select_own" on public.profile_contacts;
create policy "contacts_select_own"
  on public.profile_contacts
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "contacts_insert_own" on public.profile_contacts;
create policy "contacts_insert_own"
  on public.profile_contacts
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "contacts_update_own" on public.profile_contacts;
create policy "contacts_update_own"
  on public.profile_contacts
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Grant minimal table permissions (RLS further restricts rows)
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update on public.profile_contacts to authenticated;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.is_user_suspended(uuid) to authenticated;
