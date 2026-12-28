'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { CheckCheck } from 'lucide-react';
import {
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from '@/lib/actions/notifications';
import { formatRelativeTime } from '@/lib/datetime';
import { InlineAlert } from '@/components/ui/States';

export interface NotificationItem {
  id: string;
  event_id: string;
  event_title: string;
  actor_name: string;
  type: 'request_received' | 'request_accepted' | 'request_rejected';
  is_read: boolean;
  created_at: string;
}

function getNotificationCopy(item: NotificationItem): string {
  if (item.type === 'request_received') {
    return `${item.actor_name} ne "${item.event_title}" join karne ki request bheji hai.`;
  }
  if (item.type === 'request_accepted') {
    return `${item.actor_name} ne "${item.event_title}" ke liye tumhari request accept kar li! Ab WhatsApp chat khul sakti hai.`;
  }
  return `${item.actor_name} ne "${item.event_title}" ki request accept nahi ki.`;
}

export function NotificationsList({
  items,
}: {
  items: NotificationItem[];
}) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const unreadCount = items.filter((i) => !i.is_read).length;

  function handleMarkAll() {
    setError(null);
    startTransition(async () => {
      const res = await markAllNotificationsReadAction();
      if (res.status === 'error') {
        setError(res.message ?? 'Error aa gaya.');
      }
    });
  }

  function handleMarkOne(id: string) {
    setError(null);
    startTransition(async () => {
      const res = await markNotificationReadAction(id);
      if (res.status === 'error') {
        setError(res.message ?? 'Error aa gaya.');
      }
    });
  }

  return (
    <div className="space-y-4">
      {error && <InlineAlert variant="error" message={error} />}

      {unreadCount > 0 && (
        <div className="flex justify-end">
          <button
            type="button"
            disabled={isPending}
            onClick={handleMarkAll}
            className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-xl border border-border bg-surface px-3.5 text-sm font-semibold text-ink hover:bg-surface-muted disabled:opacity-60 cursor-pointer"
          >
            <CheckCheck className="h-4 w-4 text-emerald" aria-hidden="true" />
            <span>Sab Read Mark Karo ({unreadCount})</span>
          </button>
        </div>
      )}

      <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
        {items.map((item) => (
          <li
            key={item.id}
            className={`flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between ${
              item.is_read ? 'bg-surface' : 'bg-emerald-soft/45'
            }`}
          >
            <Link
              href={`/events/${item.event_id}`}
              onClick={() => {
                if (!item.is_read) handleMarkOne(item.id);
              }}
              className="min-w-0 flex-1"
            >
              <div className="flex items-center gap-2 text-xs text-ink-muted">
                <span className="font-semibold text-ink">
                  {item.type === 'request_accepted'
                    ? 'Accepted'
                    : item.type === 'request_rejected'
                      ? 'Rejected'
                      : 'New Request'}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {formatRelativeTime(item.created_at)}
                </span>
                {!item.is_read && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-semibold text-emerald-ink">Unread</span>
                  </>
                )}
              </div>
              <p className="mt-1 text-sm leading-relaxed text-ink">
                {getNotificationCopy(item)}
              </p>
            </Link>

            {!item.is_read && (
              <button
                type="button"
                disabled={isPending}
                onClick={() => handleMarkOne(item.id)}
                className="inline-flex min-h-[38px] items-center justify-center rounded-xl border border-border bg-surface px-3 text-xs font-semibold text-ink-muted hover:text-ink shrink-0 cursor-pointer"
              >
                Mark read
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
