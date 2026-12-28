import Link from 'next/link';
import { CalendarPlus, Pencil } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { requireProfile } from '@/lib/auth';
import { getCategoryLabel } from '@/lib/constants';
import { getTicketDateParts, isEventUpcomingPkt } from '@/lib/datetime';
import type { EventRow } from '@/lib/supabase/types';
import { EmptyState } from '@/components/ui/States';

export const dynamic = 'force-dynamic';

export default async function MyEventsPage() {
  const ctx = await requireProfile();
  const supabase = await createClient();

  const { data: events } = await supabase
    .from('events')
    .select('*')
    .eq('host_id', ctx.userId)
    .order('event_date', { ascending: true })
    .order('event_time', { ascending: true })
    .returns<EventRow[]>();

  const rows = events ?? [];
  const ids = rows.map((e) => e.id);

  const pendingCounts = new Map<string, number>();
  const acceptedCounts = new Map<string, number>();

  if (ids.length > 0) {
    const { data: reqs } = await supabase
      .from('join_requests')
      .select('event_id, status')
      .in('event_id', ids);

    for (const r of (reqs ?? []) as { event_id: string; status: string }[]) {
      if (r.status === 'pending') {
        pendingCounts.set(r.event_id, (pendingCounts.get(r.event_id) ?? 0) + 1);
      } else if (r.status === 'accepted') {
        acceptedCounts.set(
          r.event_id,
          (acceptedCounts.get(r.event_id) ?? 0) + 1
        );
      }
    }
  }

  const upcoming = rows.filter((e) =>
    isEventUpcomingPkt(e.event_date, e.event_time)
  );
  const past = rows.filter(
    (e) => !isEventUpcomingPkt(e.event_date, e.event_time)
  );

  function renderList(list: EventRow[]) {
    return (
      <ul className="space-y-3">
        {list.map((ev) => {
          const { day, month, time } = getTicketDateParts(
            ev.event_date,
            ev.event_time
          );
          const pending = pendingCounts.get(ev.id) ?? 0;
          const accepted = acceptedCounts.get(ev.id) ?? 0;

          return (
            <li
              key={ev.id}
              className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <Link href={`/events/${ev.id}`} className="flex items-center gap-4 min-w-0 flex-1">
                <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-xl bg-emerald-soft text-emerald-ink font-mono tabular-nums">
                  <span className="text-xl font-semibold leading-none">{day}</span>
                  <span className="text-[11px] font-semibold">{month}</span>
                </div>

                <div className="min-w-0">
                  <div className="text-xs text-ink-muted truncate">
                    {getCategoryLabel(ev.category)} · {time} · {ev.venue}
                    {ev.status === 'removed' && (
                      <span className="font-semibold text-danger"> · Removed</span>
                    )}
                  </div>
                  <h3 className="mt-0.5 font-display text-base font-semibold text-ink truncate">
                    {ev.title}
                  </h3>
                  <div className="mt-1 flex items-center gap-2 font-mono text-xs tabular-nums">
                    <span className="text-emerald-ink font-medium">
                      {accepted} accepted
                    </span>
                    <span aria-hidden="true" className="text-ink-muted">·</span>
                    <span
                      className={
                        pending > 0
                          ? 'text-marigold-ink font-semibold'
                          : 'text-ink-muted'
                      }
                    >
                      {pending} pending
                    </span>
                  </div>
                </div>
              </Link>

              <div className="flex items-center gap-2 shrink-0">
                <Link
                  href={`/events/${ev.id}`}
                  className="inline-flex min-h-[40px] items-center justify-center rounded-xl bg-emerald px-4 text-xs font-semibold text-white hover:bg-emerald-hover whitespace-nowrap"
                >
                  {pending > 0 ? `Review (${pending})` : 'Manage'}
                </Link>
                <Link
                  href={`/events/${ev.id}/edit`}
                  aria-label="Edit event"
                  className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-border bg-surface text-ink-muted hover:text-ink"
                >
                  <Pencil className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">
            My Events
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Jo events aap ne post kiye — pending requests yahan se accept karo.
          </p>
        </div>
        <Link
          href="/events/new"
          className="inline-flex min-h-[42px] items-center justify-center rounded-xl bg-emerald px-4 text-sm font-semibold text-white hover:bg-emerald-hover whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          Post New Event
        </Link>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={<CalendarPlus className="h-6 w-6" aria-hidden="true" />}
          title="Abhi koi event post nahi kiya"
          description="Kisi Qawali night, tech talk ya cricket match ka plan share karo!"
          actionLabel="Pehla Event Post Karo"
          actionHref="/events/new"
        />
      ) : (
        <div className="space-y-8">
          <section className="space-y-3">
            <h2 className="font-display text-lg font-semibold text-ink">
              Upcoming ({upcoming.length})
            </h2>
            {upcoming.length > 0 ? (
              renderList(upcoming)
            ) : (
              <p className="text-sm text-ink-muted">
                Abhi koi upcoming event nahi hai.
              </p>
            )}
          </section>

          {past.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-display text-lg font-semibold text-ink-muted">
                Past Events ({past.length})
              </h2>
              {renderList(past)}
            </section>
          )}
        </div>
      )}
    </div>
  );
}
