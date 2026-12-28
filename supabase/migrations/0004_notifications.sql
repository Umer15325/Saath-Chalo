-- ============================================================================
-- Saath Chalo - Migration 0004: Trigger-Generated In-App Notifications
-- Depends on: 0003_join_requests.sql
-- ============================================================================

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  actor_id uuid not null references public.profiles(id) on delete cascade,
  event_id uuid not null references public.events(id) on delete cascade,
  request_id uuid null references public.join_requests(id) on delete cascade,
  type text not null check (
    type in ('request_received', 'request_accepted', 'request_rejected')
  ),
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_recipient
  on public.notifications (recipient_id, is_read, created_at desc);

alter table public.notifications enable row level security;

-- Trigger function creates notifications reliably inside Postgres
-- (no client INSERT policy -> zero spoofed notifications)
create or replace function public.notify_on_join_request_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_host_id uuid;
begin
  select host_id into v_host_id
  from public.events
  where id = new.event_id;

  if v_host_id is null then
    return new;
  end if;

  if tg_op = 'INSERT' and new.status = 'pending' then
    insert into public.notifications (recipient_id, actor_id, event_id, request_id, type)
    values (v_host_id, new.requester_id, new.event_id, new.id, 'request_received');
  elsif tg_op = 'UPDATE' then
    if old.status = 'cancelled' and new.status = 'pending' then
      insert into public.notifications (recipient_id, actor_id, event_id, request_id, type)
      values (v_host_id, new.requester_id, new.event_id, new.id, 'request_received');
    elsif old.status = 'pending' and new.status = 'accepted' then
      insert into public.notifications (recipient_id, actor_id, event_id, request_id, type)
      values (new.requester_id, v_host_id, new.event_id, new.id, 'request_accepted');
    elsif old.status = 'pending' and new.status = 'rejected' then
      insert into public.notifications (recipient_id, actor_id, event_id, request_id, type)
      values (new.requester_id, v_host_id, new.event_id, new.id, 'request_rejected');
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_notify_join_request_insert on public.join_requests;
create trigger trg_notify_join_request_insert
  after insert on public.join_requests
  for each row execute function public.notify_on_join_request_change();

drop trigger if exists trg_notify_join_request_update on public.join_requests;
create trigger trg_notify_join_request_update
  after update of status on public.join_requests
  for each row execute function public.notify_on_join_request_change();

-- Ensure recipients can only flip is_read (cannot tamper with actor/type/message target)
create or replace function public.protect_notification_columns()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.recipient_id := old.recipient_id;
  new.actor_id := old.actor_id;
  new.event_id := old.event_id;
  new.request_id := old.request_id;
  new.type := old.type;
  new.created_at := old.created_at;
  return new;
end;
$$;

drop trigger if exists trg_protect_notification_cols on public.notifications;
create trigger trg_protect_notification_cols
  before update on public.notifications
  for each row execute function public.protect_notification_columns();

-- RLS Policies: recipient can SELECT and mark as read ONLY
drop policy if exists "notifications_select_own" on public.notifications;
create policy "notifications_select_own"
  on public.notifications
  for select
  to authenticated
  using (auth.uid() = recipient_id);

drop policy if exists "notifications_update_read_own" on public.notifications;
create policy "notifications_update_read_own"
  on public.notifications
  for update
  to authenticated
  using (auth.uid() = recipient_id)
  with check (auth.uid() = recipient_id);

grant select, update on public.notifications to authenticated;
