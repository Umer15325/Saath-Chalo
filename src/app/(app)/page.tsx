import { Calendar } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { requireProfile } from '@/lib/auth';
import { CATEGORY_IDS } from '@/lib/constants';
import { isEventUpcomingPkt } from '@/lib/datetime';
import { EventFeedFilters } from '@/components/events/EventFeedFilters';
import { TicketCard, type TicketEventItem } from '@/components/events/TicketCard';
import { EmptyState, ErrorState } from '@/components/ui/States';

export const dynamic = 'force-dynamic';

interface EventWithHost {
  id: string;
  host_id: string;
  title: string;
  category: string;
  event_date: string;
  event_time: string;
  venue: string;
  description: string;
  max_group_size: number | null;
  status: string;
  host: {
    full_name: string;
    department: string;
    batch_year: number;
  } | null;
}

export default async function EventFeedPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string }>;
}) {
  const ctx = await requireProfile();
  const params = await searchParams;
  const rawQuery = (params.q ?? '').trim();
  const rawCategory = (params.category ?? 'all').trim();
  const activeCategory = (CATEGORY_IDS as readonly string[]).includes(rawCategory)
    ? rawCategory
    : 'all';

  const supabase = await createClient();

  let query = supabase
    .from('events')
    .select(
      `
      id,
      host_id,
      title,
      category,
      event_date,
      event_time,
      venue,
      description,
      max_group_size,
      status,
      host:profiles!events_host_id_fkey (
        full_name,
        department,
        batch_year
      )
    `
    )
    .eq('status', 'active')
    .order('event_date', { ascending: true })
    .order('event_time', { ascending: true })
    .limit(100);

  if (activeCategory !== 'all') {
    query = query.eq('category', activeCategory);
  }

  const { data: rawEvents, error } = await query.returns<EventWithHost[]>();

  if (error) {
    return (
      <div className="space-y-6">
        <div className="space-y-1">
          <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">
            Upcoming Events
          </h1>
          <p className="text-sm text-ink-muted">
            NED University ke upcoming events — kisi ke saath chalo!
          </p>
        </div>
        <ErrorState
          title="Feed load nahi ho saka"
          description="Supabase connection check karo ya thori der baad page refresh karo."
        />
      </div>
    );
  }

  // Filter strictly to upcoming Karachi time (PKT) and safe keyword search
  const needle = rawQuery.toLowerCase();
  const upcomingEvents = (rawEvents ?? []).filter((ev) => {
    if (!isEventUpcomingPkt(ev.event_date, ev.event_time)) return false;
    if (!needle) return true;
    const hostName = ev.host?.full_name ?? '';
    return (
      ev.title.toLowerCase().includes(needle) ||
      ev.venue.toLowerCase().includes(needle) ||
      ev.description.toLowerCase().includes(needle) ||
      hostName.toLowerCase().includes(needle)
    );
  });

  const eventIds = upcomingEvents.map((e) => e.id);
  const acceptedMap = new Map<string, number>();
  const myRequestMap = new Map<
    string,
    'pending' | 'accepted' | 'rejected' | 'cancelled'
  >();

  if (eventIds.length > 0) {
    const [{ data: counts }, { data: myReqs }] = await Promise.all([
      supabase.rpc('get_event_accepted_counts', { p_event_ids: eventIds }),
      supabase
        .from('join_requests')
        .select('event_id, status')
        .eq('requester_id', ctx.userId)
        .in('event_id', eventIds),
    ]);

    for (const row of (counts ?? []) as { event_id: string; accepted_count: number }[]) {
      acceptedMap.set(row.event_id, Number(row.accepted_count));
    }

    for (const row of (myReqs ?? []) as {
      event_id: string;
      status: 'pending' | 'accepted' | 'rejected' | 'cancelled';
    }[]) {
      myRequestMap.set(row.event_id, row.status);
    }
  }

  const ticketItems: TicketEventItem[] = upcomingEvents.map((ev) => ({
    id: ev.id,
    title: ev.title,
    category: ev.category,
    event_date: ev.event_date,
    event_time: ev.event_time,
    venue: ev.venue,
    description: ev.description,
    max_group_size: ev.max_group_size,
    status: ev.status,
    host_name: ev.host?.full_name ?? 'NED Student',
    host_department: ev.host?.department ?? 'OTHER',
    host_batch: ev.host?.batch_year ?? 2024,
    accepted_count: acceptedMap.get(ev.id) ?? 0,
    is_host: ev.host_id === ctx.userId,
    my_request_status: myRequestMap.get(ev.id) ?? null,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl [text-wrap:balance]">
            Upcoming Campus Events
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Assalam-o-Alaikum {ctx.profile.full_name.split(' ')[0]} — dekh lo kaun kahan ja raha hai.
          </p>
        </div>
        <p className="font-mono text-xs text-ink-muted tabular-nums">
          {ticketItems.length} upcoming
        </p>
      </div>

      <EventFeedFilters
        initialQuery={rawQuery}
        initialCategory={activeCategory}
      />

      {ticketItems.length === 0 ? (
        <EmptyState
          icon={<Calendar className="h-6 w-6" aria-hidden="true" />}
          title={
            rawQuery || activeCategory !== 'all'
              ? 'Koi matching event nahi mila'
              : 'Abhi koi upcoming event nahi hai'
          }
          description={
            rawQuery || activeCategory !== 'all'
              ? 'Filter clear karo ya khud apna plan post karo!'
              : 'Pehla event post karo aur doston ko saath chalne ka mauka do.'
          }
          actionLabel="Post Event"
          actionHref="/events/new"
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {ticketItems.map((event) => (
            <TicketCard key={event.id} event={event} />
          ))}
        </div>
      )}
    </div>
  );
}
