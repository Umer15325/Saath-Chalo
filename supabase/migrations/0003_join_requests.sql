-- ============================================================================
-- Saath Chalo - Migration 0003: Join Requests, Atomic Accept RPC & WhatsApp RLS
-- Depends on: 0001_profiles_contacts.sql, 0002_events.sql
-- ============================================================================

create table if not exists public.join_requests (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  requester_id uuid not null references public.profiles(id) on delete cascade,
  note text null check (note is null or char_length(trim(note)) <= 280),
  status text not null default 'pending' check (
    status in ('pending', 'accepted', 'rejected', 'cancelled')
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (event_id, requester_id)
);

create index if not exists idx_join_requests_event_status
  on public.join_requests (event_id, status);

create index if not exists idx_join_requests_requester
  on public.join_requests (requester_id, created_at desc);

alter table public.join_requests enable row level security;

drop trigger if exists trg_join_requests_updated_at on public.join_requests;
create trigger trg_join_requests_updated_at
  before update on public.join_requests
  for each row execute function public.handle_updated_at();

-- Helper functions (SECURITY DEFINER to avoid cross-table RLS recursion)
create or replace function public.is_event_host(p_user_id uuid, p_event_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.events e
    where e.id = p_event_id
      and e.host_id = p_user_id
  );
$$;

create or replace function public.has_join_request(p_user_id uuid, p_event_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.join_requests jr
    where jr.event_id = p_event_id
      and jr.requester_id = p_user_id
  );
$$;

-- Strict WhatsApp visibility helper:
-- Returns TRUE only when viewer and target are (event host <-> accepted requester)
-- on a shared active event and neither account is suspended.
-- Migration 0005 adds block checks to this exact function.
create or replace function public.can_view_whatsapp(p_viewer_id uuid, p_target_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    p_viewer_id = p_target_id
    or exists (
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
    );
$$;

-- Safe public seat counter (returns only integer count, never exposes requester identities)
create or replace function public.get_event_accepted_counts(p_event_ids uuid[])
returns table (event_id uuid, accepted_count bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select jr.event_id, count(*)::bigint as accepted_count
  from public.join_requests jr
  where jr.event_id = any(p_event_ids)
    and jr.status = 'accepted'
  group by jr.event_id;
$$;

-- Guard inserts: no self-join, must be active & upcoming, rate limit 15/hour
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

drop trigger if exists trg_before_insert_join_request on public.join_requests;
create trigger trg_before_insert_join_request
  before insert on public.join_requests
  for each row execute function public.before_insert_join_request();

-- Guard direct updates so requesters can only CANCEL (or re-request from cancelled)
-- and cannot self-accept!
create or replace function public.before_update_join_request()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_jwt_role text := coalesce(current_setting('request.jwt.claim.role', true), '');
begin
  if v_jwt_role = 'authenticated' and auth.uid() = old.requester_id then
    -- Requester may cancel a pending/accepted request, or re-open a cancelled request
    if new.status = 'cancelled' and old.status in ('pending', 'accepted') then
      return new;
    end if;
    if new.status = 'pending' and old.status = 'cancelled' then
      perform public.enforce_rate_limit(new.requester_id, 'join_request', 15, interval '1 hour');
      return new;
    end if;
    raise exception 'INVALID_REQUEST_TRANSITION' using errcode = 'P0001';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_before_update_join_request on public.join_requests;
create trigger trg_before_update_join_request
  before update on public.join_requests
  for each row execute function public.before_update_join_request();

-- Atomic host accept/reject RPC using row-level lock (FOR UPDATE)
-- Prevents race condition where two simultaneous accepts exceed max_group_size.
create or replace function public.respond_to_join_request(
  p_request_id uuid,
  p_decision text
)
returns public.join_requests
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_req public.join_requests;
  v_event record;
  v_accepted_count integer;
begin
  if auth.uid() is null then
    raise exception 'UNAUTHENTICATED' using errcode = 'P0001';
  end if;

  if p_decision not in ('accepted', 'rejected') then
    raise exception 'INVALID_DECISION' using errcode = 'P0001';
  end if;

  select * into v_req
  from public.join_requests
  where id = p_request_id;

  if not found then
    raise exception 'REQUEST_NOT_FOUND' using errcode = 'P0001';
  end if;

  -- Lock parent event row to serialize seat-capacity checks
  select id, host_id, status, max_group_size
    into v_event
  from public.events
  where id = v_req.event_id
  for update;

  if v_event.host_id <> auth.uid() then
    raise exception 'NOT_EVENT_HOST' using errcode = 'P0001';
  end if;

  if v_event.status <> 'active' then
    raise exception 'EVENT_REMOVED' using errcode = 'P0001';
  end if;

  if v_req.status <> 'pending' then
    raise exception 'REQUEST_ALREADY_HANDLED' using errcode = 'P0001';
  end if;

  if p_decision = 'accepted' and v_event.max_group_size is not null then
    select count(*) into v_accepted_count
    from public.join_requests
    where event_id = v_req.event_id
      and status = 'accepted';

    if v_accepted_count >= v_event.max_group_size then
      raise exception 'EVENT_FULL' using errcode = 'P0001';
    end if;
  end if;

  update public.join_requests
  set status = p_decision, updated_at = now()
  where id = p_request_id
  returning * into v_req;

  return v_req;
end;
$$;

-- RLS policies for join_requests
drop policy if exists "join_requests_select_policy" on public.join_requests;
create policy "join_requests_select_policy"
  on public.join_requests
  for select
  to authenticated
  using (
    auth.uid() = requester_id
    or public.is_event_host(auth.uid(), event_id)
    or public.is_admin()
  );

drop policy if exists "join_requests_insert_own" on public.join_requests;
create policy "join_requests_insert_own"
  on public.join_requests
  for insert
  to authenticated
  with check (
    auth.uid() = requester_id
    and status = 'pending'
  );

drop policy if exists "join_requests_update_requester" on public.join_requests;
create policy "join_requests_update_requester"
  on public.join_requests
  for update
  to authenticated
  using (auth.uid() = requester_id)
  with check (auth.uid() = requester_id);

-- Widen events SELECT so requesters can still inspect events they requested (e.g. past/accepted)
drop policy if exists "events_select_policy" on public.events;
create policy "events_select_policy"
  on public.events
  for select
  to authenticated
  using (
    auth.uid() = host_id
    or public.is_admin()
    or public.has_join_request(auth.uid(), id)
    or (
      status = 'active'
      and public.event_starts_at_pkt(event_date, event_time) >= now()
      and not public.is_user_suspended(host_id)
    )
  );

-- Widen profile_contacts SELECT strictly to self OR poster <-> accepted member
drop policy if exists "contacts_select_own" on public.profile_contacts;
drop policy if exists "contacts_select_authorized" on public.profile_contacts;
create policy "contacts_select_authorized"
  on public.profile_contacts
  for select
  to authenticated
  using (public.can_view_whatsapp(auth.uid(), user_id));

grant select, insert, update on public.join_requests to authenticated;
grant execute on function public.is_event_host(uuid, uuid) to authenticated;
grant execute on function public.has_join_request(uuid, uuid) to authenticated;
grant execute on function public.can_view_whatsapp(uuid, uuid) to authenticated;
grant execute on function public.get_event_accepted_counts(uuid[]) to authenticated;
grant execute on function public.respond_to_join_request(uuid, text) to authenticated;
