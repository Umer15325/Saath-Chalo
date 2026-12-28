-- ============================================================================
-- Saath Chalo - Migration 0005: Blocks, Reports, Moderation & Block-Aware RLS
-- Depends on: 0001..0004
-- ============================================================================

-- 1. User blocks (bidirectional hiding enforced in RLS)
create table if not exists public.blocks (
  blocker_id uuid not null references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

create index if not exists idx_blocks_blocked on public.blocks (blocked_id);

alter table public.blocks enable row level security;

drop policy if exists "blocks_select_own" on public.blocks;
create policy "blocks_select_own"
  on public.blocks
  for select
  to authenticated
  using (auth.uid() = blocker_id);

drop policy if exists "blocks_insert_own" on public.blocks;
create policy "blocks_insert_own"
  on public.blocks
  for insert
  to authenticated
  with check (auth.uid() = blocker_id);

drop policy if exists "blocks_delete_own" on public.blocks;
create policy "blocks_delete_own"
  on public.blocks
  for delete
  to authenticated
  using (auth.uid() = blocker_id);

grant select, insert, delete on public.blocks to authenticated;

-- 2. Bidirectional block check helper
create or replace function public.is_blocked_between(p_user_a uuid, p_user_b uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    p_user_a is not null
    and p_user_b is not null
    and p_user_a <> p_user_b
    and exists (
      select 1
      from public.blocks b
      where (b.blocker_id = p_user_a and b.blocked_id = p_user_b)
         or (b.blocker_id = p_user_b and b.blocked_id = p_user_a)
    );
$$;

-- 3. Reports table for moderation
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  target_type text not null check (target_type in ('event', 'user')),
  target_event_id uuid null references public.events(id) on delete set null,
  target_user_id uuid null references public.profiles(id) on delete set null,
  reason text not null check (
    reason in ('spam', 'harassment', 'fake_event', 'inappropriate', 'other')
  ),
  details text null check (details is null or char_length(trim(details)) <= 500),
  status text not null default 'open' check (status in ('open', 'resolved', 'dismissed')),
  reviewed_by uuid null references public.profiles(id) on delete set null,
  reviewed_at timestamptz null,
  created_at timestamptz not null default now(),
  check (
    (target_type = 'event' and target_event_id is not null and target_user_id is null)
    or
    (target_type = 'user' and target_user_id is not null and target_event_id is null)
  )
);

create index if not exists idx_reports_status_created
  on public.reports (status, created_at desc);

alter table public.reports enable row level security;

create or replace function public.before_insert_report()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if public.is_user_suspended(new.reporter_id) then
    raise exception 'ACCOUNT_SUSPENDED' using errcode = 'P0001';
  end if;

  if new.target_type = 'user' and new.target_user_id = new.reporter_id then
    raise exception 'CANNOT_REPORT_SELF' using errcode = 'P0001';
  end if;

  perform public.enforce_rate_limit(new.reporter_id, 'report', 5, interval '1 hour');
  return new;
end;
$$;

drop trigger if exists trg_before_insert_report on public.reports;
create trigger trg_before_insert_report
  before insert on public.reports
  for each row execute function public.before_insert_report();

drop policy if exists "reports_select_own_or_admin" on public.reports;
create policy "reports_select_own_or_admin"
  on public.reports
  for select
  to authenticated
  using (auth.uid() = reporter_id or public.is_admin());

drop policy if exists "reports_insert_own" on public.reports;
create policy "reports_insert_own"
  on public.reports
  for insert
  to authenticated
  with check (
    auth.uid() = reporter_id
    and status = 'open'
    and reviewed_by is null
  );

drop policy if exists "reports_update_admin" on public.reports;
create policy "reports_update_admin"
  on public.reports
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

grant select, insert, update on public.reports to authenticated;

-- 4. Upgrade WhatsApp visibility, events, profiles, and join_requests guards
-- to enforce bidirectional blocking everywhere in Postgres!
create or replace function public.can_view_whatsapp(p_viewer_id uuid, p_target_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    p_viewer_id = p_target_id
    or (
      not public.is_blocked_between(p_viewer_id, p_target_id)
      and exists (
        select 1
        from public.join_requests jr
        join public.events e on e.id = jr.event_id
        where jr.status = 'accepted'
          and e.status = 'active'
          and not public.is_user_suspended(p_viewer_id)
          and not public.is_user_suspended(p_target_id)
          and (
            (e.host_id = p_viewer_id and jr.requester_id = p_target_id)
            or
            (e.host_id = p_target_id and jr.requester_id = p_viewer_id)
          )
      )
    );
$$;

-- Upgrade join request insert trigger to reject blocked pairs
create or replace function public.before_insert_join_request()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_event record;
begin
  if public.is_user_suspended(new.requester_id) then
    raise exception 'ACCOUNT_SUSPENDED' using errcode = 'P0001';
  end if;

  select id, host_id, status, event_date, event_time
    into v_event
  from public.events
  where id = new.event_id;

  if not found or v_event.status <> 'active' then
    raise exception 'EVENT_NOT_FOUND' using errcode = 'P0001';
  end if;

  if v_event.host_id = new.requester_id then
    raise exception 'CANNOT_JOIN_OWN_EVENT' using errcode = 'P0001';
  end if;

  if public.is_blocked_between(new.requester_id, v_event.host_id) then
    raise exception 'USER_BLOCKED' using errcode = 'P0001';
  end if;

  if public.event_starts_at_pkt(v_event.event_date, v_event.event_time) < now() then
    raise exception 'EVENT_ALREADY_STARTED' using errcode = 'P0001';
  end if;

  if public.is_user_suspended(v_event.host_id) then
    raise exception 'HOST_UNAVAILABLE' using errcode = 'P0001';
  end if;

  perform public.enforce_rate_limit(new.requester_id, 'join_request', 15, interval '1 hour');
  return new;
end;
$$;

-- Upgrade events SELECT policy to hide blocked hosts
drop policy if exists "events_select_policy" on public.events;
create policy "events_select_policy"
  on public.events
  for select
  to authenticated
  using (
    auth.uid() = host_id
    or public.is_admin()
    or (
      not public.is_blocked_between(auth.uid(), host_id)
      and (
        public.has_join_request(auth.uid(), id)
        or (
          status = 'active'
          and public.event_starts_at_pkt(event_date, event_time) >= now()
          and not public.is_user_suspended(host_id)
        )
      )
    )
  );

-- Keep join_requests hidden between blocked users (admins still see for moderation)
drop policy if exists "join_requests_select_policy" on public.join_requests;
create policy "join_requests_select_policy"
  on public.join_requests
  for select
  to authenticated
  using (
    auth.uid() = requester_id
    or public.is_admin()
    or (
      public.is_event_host(auth.uid(), event_id)
      and not public.is_blocked_between(auth.uid(), requester_id)
    )
  );

-- Keep blocked students' profiles visible to blocker on /profile so they can unblock,
-- while hiding active event discovery across blocks.
grant execute on function public.is_blocked_between(uuid, uuid) to authenticated;
