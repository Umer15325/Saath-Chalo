-- ============================================================================
-- Saath Chalo - Migration 0002: Events table, PKT timezone helper & RLS
-- Depends on: 0001_profiles_contacts.sql
-- ============================================================================

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 4 and 100),
  category text not null check (
    category in ('qawali', 'tech_talk', 'sports', 'society', 'workshop', 'other')
  ),
  event_date date not null,
  event_time time not null,
  venue text not null check (char_length(trim(venue)) between 3 and 120),
  description text not null check (char_length(trim(description)) between 10 and 1000),
  max_group_size smallint null check (max_group_size is null or (max_group_size between 1 and 50)),
  status text not null default 'active' check (status in ('active', 'removed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_events_upcoming
  on public.events (status, event_date asc, event_time asc);

create index if not exists idx_events_host
  on public.events (host_id, event_date desc);

create index if not exists idx_events_category
  on public.events (category, event_date asc);

alter table public.events enable row level security;

-- Interpret event_date + event_time in Karachi local time (Asia/Karachi, UTC+5)
create or replace function public.event_starts_at_pkt(p_date date, p_time time)
returns timestamptz
language sql
immutable
set search_path = ''
as $$
  select (p_date + p_time) at time zone 'Asia/Karachi';
$$;

drop trigger if exists trg_events_updated_at on public.events;
create trigger trg_events_updated_at
  before update on public.events
  for each row execute function public.handle_updated_at();

-- Validate upcoming PKT datetime & rate-limit event creation (5 events / 24h)
create or replace function public.before_insert_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if public.is_user_suspended(new.host_id) then
    raise exception 'ACCOUNT_SUSPENDED' using errcode = 'P0001';
  end if;

  if public.event_starts_at_pkt(new.event_date, new.event_time) < now() then
    raise exception 'EVENT_MUST_BE_UPCOMING' using errcode = 'P0001';
  end if;

  perform public.enforce_rate_limit(new.host_id, 'create_event', 5, interval '24 hours');
  return new;
end;
$$;

drop trigger if exists trg_before_insert_event on public.events;
create trigger trg_before_insert_event
  before insert on public.events
  for each row execute function public.before_insert_event();

-- Prevent non-admin hosts from un-removing moderated events
create or replace function public.before_update_event()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.status = 'removed' and not public.is_admin() then
    raise exception 'EVENT_REMOVED_BY_ADMIN' using errcode = 'P0001';
  end if;

  if new.status <> old.status and not public.is_admin() then
    new.status := old.status;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_before_update_event on public.events;
create trigger trg_before_update_event
  before update on public.events
  for each row execute function public.before_update_event();

-- RLS Policies for events
drop policy if exists "events_select_policy" on public.events;
create policy "events_select_policy"
  on public.events
  for select
  to authenticated
  using (
    auth.uid() = host_id
    or public.is_admin()
    or (
      status = 'active'
      and public.event_starts_at_pkt(event_date, event_time) >= now()
      and not public.is_user_suspended(host_id)
    )
  );

drop policy if exists "events_insert_own" on public.events;
create policy "events_insert_own"
  on public.events
  for insert
  to authenticated
  with check (
    auth.uid() = host_id
    and status = 'active'
    and not public.is_user_suspended(auth.uid())
  );

drop policy if exists "events_update_own_or_admin" on public.events;
create policy "events_update_own_or_admin"
  on public.events
  for update
  to authenticated
  using (auth.uid() = host_id or public.is_admin())
  with check (auth.uid() = host_id or public.is_admin());

drop policy if exists "events_delete_own_or_admin" on public.events;
create policy "events_delete_own_or_admin"
  on public.events
  for delete
  to authenticated
  using (auth.uid() = host_id or public.is_admin());

grant select, insert, update, delete on public.events to authenticated;
grant execute on function public.event_starts_at_pkt(date, time) to authenticated;
