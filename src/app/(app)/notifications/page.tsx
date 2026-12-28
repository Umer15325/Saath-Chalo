import { Bell } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { requireProfile } from '@/lib/auth';
import {
  NotificationsList,
  type NotificationItem,
} from '@/components/notifications/NotificationsList';
import { EmptyState } from '@/components/ui/States';

export const dynamic = 'force-dynamic';

interface RawNotificationRow {
  id: string;
  event_id: string;
  type: 'request_received' | 'request_accepted' | 'request_rejected';
  is_read: boolean;
  created_at: string;
  actor: { full_name: string } | null;
  event: { title: string } | null;
}

export default async function NotificationsPage() {
  const ctx = await requireProfile();
  const supabase = await createClient();

  const { data } = await supabase
    .from('notifications')
    .select(
      `
      id,
      event_id,
      type,
      is_read,
      created_at,
      actor:profiles!notifications_actor_id_fkey ( full_name ),
      event:events!notifications_event_id_fkey ( title )
    `
    )
    .eq('recipient_id', ctx.userId)
    .order('created_at', { ascending: false })
    .limit(50)
    .returns<RawNotificationRow[]>();

  const items: NotificationItem[] = (data ?? []).map((n) => ({
    id: n.id,
    event_id: n.event_id,
    event_title: n.event?.title ?? 'Event',
    actor_name: n.actor?.full_name ?? 'NED Student',
    type: n.type,
    is_read: n.is_read,
    created_at: n.created_at,
  }));

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">
          Notifications
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Nayi, accepted aur rejected join requests ke updates.
        </p>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={<Bell className="h-6 w-6" aria-hidden="true" />}
          title="Abhi koi notification nahi"
          description="Jab koi tumhare event pe join request bhejega ya host jawab dega, alert yahan aayegi."
          actionLabel="Events Feed"
          actionHref="/"
        />
      ) : (
        <NotificationsList items={items} />
      )}
    </div>
  );
}
