import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, MapPin, Pencil, Users } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { requireProfile } from '@/lib/auth';
import { getCategoryLabel, getDepartmentShort } from '@/lib/constants';
import { getTicketDateParts, isEventUpcomingPkt } from '@/lib/datetime';
import { uuidSchema } from '@/lib/validation';
import { JoinEventControls } from '@/components/requests/JoinControls';
import {
  HostRequestsQueue,
  type HostRequestItem,
} from '@/components/requests/HostRequestsQueue';
import { WhatsAppButton } from '@/components/requests/WhatsAppButton';
import { BlockButton, ReportDialog } from '@/components/moderation/ModerationControls';
import { InlineAlert } from '@/components/ui/States';

export const dynamic = 'force-dynamic';

interface EventDetailRow {
  id: string;
  host_id: string;
  title: string;
  category: string;
  event_date: string;
  event_time: string;
  venue: string;
  description: string;
  max_group_size: number | null;
  status: 'active' | 'removed';
  host: {
    id: string;
    full_name: string;
    department: string;
    batch_year: number;
  } | null;
}

interface HostQueueRow {
  id: string;
  requester_id: string;
  note: string | null;
  status: 'pending' | 'accepted' | 'rejected' | 'cancelled';
  requester: {
    full_name: string;
    department: string;
    batch_year: number;
  } | null;
}

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const ctx = await requireProfile();
  const { id } = await params;

  if (!uuidSchema.safeParse(id).success) {
    notFound();
  }

  const supabase = await createClient();
  const { data: event } = await supabase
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
        id,
        full_name,
        department,
        batch_year
      )
    `
    )
    .eq('id', id)
    .maybeSingle<EventDetailRow>();

  if (!event) {
    notFound();
  }

  const isHost = event.host_id === ctx.userId;
  const isUpcoming = isEventUpcomingPkt(event.event_date, event.event_time);
  const { day, month, weekday, time, fullDate } = getTicketDateParts(
    event.event_date,
    event.event_time
  );

  // Accepted count via safe SQL RPC
  const { data: counts } = await supabase.rpc('get_event_accepted_counts', {
    p_event_ids: [event.id],
  });
  const acceptedCount = Number(
    ((counts ?? []) as { event_id: string; accepted_count: number }[])[0]
      ?.accepted_count ?? 0
  );
  const isFull =
    event.max_group_size !== null && acceptedCount >= event.max_group_size;

  // Fetch host queue or requester status + authorized WhatsApp contacts via RLS
  let myRequest: {
    id: string;
    status: 'pending' | 'accepted' | 'rejected' | 'cancelled';
    note: string | null;
  } | null = null;
  let hostWhatsApp: string | null = null;
  let hostQueue: HostRequestItem[] = [];

  if (isHost) {
    const { data: reqRows } = await supabase
      .from('join_requests')
      .select(
        `
        id,
        requester_id,
        note,
        status,
        requester:profiles!join_requests_requester_id_fkey (
          full_name,
          department,
          batch_year
        )
      `
      )
      .eq('event_id', event.id)
      .order('created_at', { ascending: true })
      .returns<HostQueueRow[]>();

    const acceptedIds = (reqRows ?? [])
      .filter((r) => r.status === 'accepted')
      .map((r) => r.requester_id);

    const contactsMap = new Map<string, string>();
    if (acceptedIds.length > 0) {
      // RLS strictly filters profile_contacts to accepted members only
      const { data: contacts } = await supabase
        .from('profile_contacts')
        .select('user_id, whatsapp_number')
        .in('user_id', acceptedIds);
      for (const c of (contacts ?? []) as { user_id: string; whatsapp_number: string }[]) {
        contactsMap.set(c.user_id, c.whatsapp_number);
      }
    }

    hostQueue = (reqRows ?? []).map((r) => ({
      id: r.id,
      requester_id: r.requester_id,
      requester_name: r.requester?.full_name ?? 'NED Student',
      requester_department: r.requester?.department ?? 'OTHER',
      requester_batch: r.requester?.batch_year ?? 2024,
      note: r.note,
      status: r.status,
      whatsapp_number:
        r.status === 'accepted' ? contactsMap.get(r.requester_id) ?? null : null,
    }));
  } else {
    const { data: req } = await supabase
      .from('join_requests')
      .select('id, status, note')
      .eq('event_id', event.id)
      .eq('requester_id', ctx.userId)
      .maybeSingle<{
        id: string;
        status: 'pending' | 'accepted' | 'rejected' | 'cancelled';
        note: string | null;
      }>();

    myRequest = req ?? null;

    if (myRequest?.status === 'accepted') {
      // RLS strictly returns host's WhatsApp ONLY when request is accepted & unblocked
      const { data: contact } = await supabase
        .from('profile_contacts')
        .select('whatsapp_number')
        .eq('user_id', event.host_id)
        .maybeSingle<{ whatsapp_number: string }>();
      hostWhatsApp = contact?.whatsapp_number ?? null;
    }
  }

  const isMarigoldStub =
    event.category === 'qawali' || event.category === 'society';

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link
        href="/"
        className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Wapas Feed pe</span>
      </Link>

      {event.status === 'removed' && (
        <InlineAlert
          variant="error"
          message="Admin ne yeh event moderation review ke baad feed se remove kar diya hai."
        />
      )}

      {/* Main Ticket Detail Card */}
      <article className="overflow-hidden rounded-3xl border border-border bg-surface">
        <div className="flex flex-col sm:flex-row">
          <div
            className={`flex shrink-0 items-center justify-between gap-2 px-6 py-4 sm:w-36 sm:flex-col sm:justify-center ticket-perf-h sm:border-b-0 sm:border-r sm:border-dashed sm:border-border ${
              isMarigoldStub
                ? 'bg-marigold-soft text-marigold-ink'
                : 'bg-emerald-soft text-emerald-ink'
            }`}
          >
            <div className="flex items-baseline gap-1.5 sm:flex-col sm:items-center sm:gap-0">
              <span className="font-mono text-4xl font-semibold leading-none tabular-nums">
                {day}
              </span>
              <span className="font-mono text-sm font-semibold uppercase tracking-wider">
                {month}
              </span>
            </div>
            <div className="text-right font-mono text-xs tabular-nums sm:mt-2 sm:text-center">
              <div>{weekday}</div>
              <div className="font-semibold">{time}</div>
            </div>
          </div>

          <div className="flex-1 p-6 sm:p-7 space-y-4">
            <div className="text-xs text-ink-muted">
              <span className="font-semibold text-ink">
                {getCategoryLabel(event.category)}
              </span>
              <span aria-hidden="true"> · </span>
              <span>{fullDate}</span>
            </div>

            <h1 className="font-display text-2xl font-bold leading-snug text-ink sm:text-3xl [text-wrap:balance]">
              {event.title}
            </h1>

            <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink-muted">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-emerald" aria-hidden="true" />
                {event.venue}
              </span>
              <span className="inline-flex items-center gap-1.5 font-mono tabular-nums text-xs sm:text-sm">
                <Users className="h-4 w-4 text-emerald" aria-hidden="true" />
                {event.max_group_size !== null
                  ? `${acceptedCount} / ${event.max_group_size} joined`
                  : `${acceptedCount} joined · Open`}
              </span>
            </div>

            <p className="whitespace-pre-line text-sm leading-relaxed text-ink pt-1">
              {event.description}
            </p>

            <div className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-sm">
                <span className="text-ink-muted">Hosted by </span>
                <span className="font-semibold text-ink">
                  {event.host?.full_name ?? 'NED Student'}
                </span>
                <span className="text-ink-muted">
                  {' '}
                  · {getDepartmentShort(event.host?.department ?? 'OTHER')} &apos;
                  {String(event.host?.batch_year ?? 2024).slice(-2)}
                </span>
              </div>

              {isHost ? (
                <Link
                  href={`/events/${event.id}/edit`}
                  className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-border bg-surface px-4 text-sm font-semibold text-ink hover:bg-surface-muted whitespace-nowrap shrink-0"
                >
                  <Pencil className="h-4 w-4" aria-hidden="true" />
                  <span>Edit / Delete</span>
                </Link>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <ReportDialog targetType="event" targetId={event.id} label="Report Event" />
                  <BlockButton
                    targetUserId={event.host_id}
                    targetName={event.host?.full_name ?? 'user'}
                    compact
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </article>

      {/* Host WhatsApp revealed strictly for accepted requester */}
      {!isHost && myRequest?.status === 'accepted' && hostWhatsApp && (
        <div className="flex flex-col gap-3 rounded-2xl border border-emerald/40 bg-emerald-soft p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-emerald-ink">
              Host se WhatsApp pe rabta karo
            </h2>
            <p className="mt-0.5 text-xs text-ink-muted">
              Meeting point ya timing confirm karne ke liye direct chat kholo.
            </p>
          </div>
          <WhatsAppButton
            phoneE164={hostWhatsApp}
            eventTitle={event.title}
          />
        </div>
      )}

      {/* Join Controls (student) OR Incoming Requests Queue (host) */}
      {event.status === 'active' &&
        (isHost ? (
          <section className="space-y-4">
            <h2 className="font-display text-xl font-bold text-ink">
              Join Requests Manage Karo
            </h2>
            <HostRequestsQueue
              eventId={event.id}
              eventTitle={event.title}
              requests={hostQueue}
              isFull={isFull}
            />
          </section>
        ) : (
          <JoinEventControls
            eventId={event.id}
            isFull={isFull}
            isUpcoming={isUpcoming}
            existingRequest={myRequest}
          />
        ))}
    </div>
  );
}
