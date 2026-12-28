'use client';

import Link from 'next/link';
import { getCategoryLabel, getDepartmentShort } from '@/lib/constants';
import { getTicketDateParts } from '@/lib/datetime';

export interface TicketEventItem {
  id: string;
  title: string;
  category: string;
  event_date: string;
  event_time: string;
  venue: string;
  description: string;
  max_group_size: number | null;
  status: string;
  host_name: string;
  host_department: string;
  host_batch: number;
  accepted_count: number;
  is_host: boolean;
  my_request_status?: 'pending' | 'accepted' | 'rejected' | 'cancelled' | null;
}

export function TicketCard({ event }: { event: TicketEventItem }) {
  const { day, month, weekday, time } = getTicketDateParts(
    event.event_date,
    event.event_time
  );

  const isFull =
    event.max_group_size !== null &&
    event.accepted_count >= event.max_group_size;

  const isMarigoldStub =
    event.category === 'qawali' || event.category === 'society';

  const statusText = event.is_host
    ? 'Your post'
    : event.my_request_status === 'accepted'
      ? 'Accepted'
      : event.my_request_status === 'pending'
        ? 'Pending'
        : event.my_request_status === 'rejected'
          ? 'Rejected'
          : isFull
            ? 'Full'
            : null;

  const actionLabel = event.is_host
    ? 'Manage'
    : event.my_request_status === 'accepted'
      ? 'Open Chat'
      : event.my_request_status === 'pending'
        ? 'Pending'
        : isFull
          ? 'View'
          : 'Join Karo';

  return (
    <Link
      href={`/events/${event.id}`}
      className="group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-surface transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0 sm:flex-row"
    >
      {/* Ticket Date Stub */}
      <div
        className={`relative flex shrink-0 items-center justify-between gap-2 px-4 py-3 sm:w-[104px] sm:flex-col sm:justify-center sm:px-3 sm:py-5 ticket-perf-h sm:border-b-0 sm:border-r sm:border-dashed sm:border-border ${
          isMarigoldStub
            ? 'bg-marigold-soft text-marigold-ink'
            : 'bg-emerald-soft text-emerald-ink'
        }`}
      >
        <div className="flex items-baseline gap-1.5 sm:flex-col sm:items-center sm:gap-0">
          <span className="font-mono text-2xl font-semibold leading-none tracking-tight tabular-nums sm:text-3xl">
            {day}
          </span>
          <span className="font-mono text-xs font-semibold uppercase tracking-wider">
            {month}
          </span>
        </div>

        <div className="text-right font-mono text-[11px] font-medium tabular-nums sm:mt-2 sm:text-center opacity-90">
          <div>{weekday}</div>
          <div>{time}</div>
        </div>

        {/* Decorative ticket notch cutouts matching canvas background */}
        <span
          aria-hidden="true"
          className="hidden sm:block absolute -right-2 -top-2 h-4 w-4 rounded-full border border-border bg-canvas"
        />
        <span
          aria-hidden="true"
          className="hidden sm:block absolute -bottom-2 -right-2 h-4 w-4 rounded-full border border-border bg-canvas"
        />
      </div>

      {/* Main Ticket Body */}
      <div className="flex flex-1 flex-col justify-between p-4 sm:p-5 min-w-0">
        <div>
          {/* Clean unboxed metadata kicker — zero pill clutter */}
          <div className="flex items-center gap-1.5 text-xs text-ink-muted truncate">
            <span className="font-medium text-ink">
              {getCategoryLabel(event.category)}
            </span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{event.venue}</span>
            {statusText && (
              <>
                <span aria-hidden="true">·</span>
                <span
                  className={
                    statusText === 'Accepted' || statusText === 'Your post'
                      ? 'font-semibold text-emerald-ink'
                      : statusText === 'Pending'
                        ? 'font-semibold text-marigold-ink'
                        : 'font-semibold text-danger'
                  }
                >
                  {statusText}
                </span>
              </>
            )}
          </div>

          <h3 className="mt-1.5 font-display text-lg font-semibold leading-snug text-ink group-hover:text-emerald transition-colors line-clamp-2">
            {event.title}
          </h3>

          <p className="mt-1 text-sm text-ink-muted truncate">
            {event.host_name}
            <span aria-hidden="true"> · </span>
            {getDepartmentShort(event.host_department)} &apos;
            {String(event.host_batch).slice(-2)}
          </p>
        </div>

        <div className="mt-4 flex items-center justify-between gap-3 border-t border-border pt-3">
          <div className="font-mono text-xs text-ink-muted tabular-nums whitespace-nowrap">
            {event.max_group_size !== null ? (
              <span>
                {event.accepted_count} / {event.max_group_size} joined
              </span>
            ) : (
              <span>{event.accepted_count} joined · Open</span>
            )}
          </div>

          <span
            className={`inline-flex min-h-[36px] items-center justify-center rounded-xl px-4 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              event.my_request_status === 'accepted' || event.is_host
                ? 'bg-emerald-soft text-emerald-ink'
                : event.my_request_status === 'pending'
                  ? 'bg-marigold-soft text-marigold-ink'
                  : isFull
                    ? 'bg-surface-muted text-ink-muted'
                    : 'bg-emerald text-white group-hover:bg-emerald-hover'
            }`}
          >
            {actionLabel}
          </span>
        </div>
      </div>
    </Link>
  );
}
