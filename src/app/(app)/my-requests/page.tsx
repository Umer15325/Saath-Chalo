import Link from 'next/link';
import { Inbox } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { requireProfile } from '@/lib/auth';
import { getCategoryLabel, getDepartmentShort } from '@/lib/constants';
import { getTicketDateParts } from '@/lib/datetime';
import { WhatsAppButton } from '@/components/requests/WhatsAppButton';
import { EmptyState } from '@/components/ui/States';

export const dynamic = 'force-dynamic';

interface MyRequestJoinRow {
  id: string;
  event_id: string;
  note: string | null;
  status: 'pending' | 'accepted' | 'rejected' | 'cancelled';
  created_at: string;
  event: {
    id: string;
    host_id: string;
    title: string;
    category: string;
    event_date: string;
    event_time: string;
    venue: string;
    status: string;
    host: {
      full_name: string;
      department: string;
      batch_year: number;
    } | null;
  } | null;
}

export default async function MyRequestsPage() {
  const ctx = await requireProfile();
  const supabase = await createClient();

  const { data: rows } = await supabase
    .from('join_requests')
    .select(
      `
      id,
      event_id,
      note,
      status,
      created_at,
      event:events!join_requests_event_id_fkey (
        id,
        host_id,
        title,
        category,
        event_date,
        event_time,
        venue,
        status,
        host:profiles!events_host_id_fkey (
          full_name,
          department,
          batch_year
        )
      )
    `
    )
    .eq('requester_id', ctx.userId)
    .neq('status', 'cancelled')
    .order('created_at', { ascending: false })
    .returns<MyRequestJoinRow[]>();

  const requests = (rows ?? []).filter((r) => r.event !== null);

  // Fetch host WhatsApp numbers strictly for accepted requests (RLS double-enforced!)
  const acceptedHostIds = Array.from(
    new Set(
      requests
        .filter((r) => r.status === 'accepted' && r.event?.host_id)
        .map((r) => r.event!.host_id)
    )
  );

  const hostPhoneMap = new Map<string, string>();
  if (acceptedHostIds.length > 0) {
    const { data: contacts } = await supabase
      .from('profile_contacts')
      .select('user_id, whatsapp_number')
      .in('user_id', acceptedHostIds);

    for (const c of (contacts ?? []) as { user_id: string; whatsapp_number: string }[]) {
      hostPhoneMap.set(c.user_id, c.whatsapp_number);
    }
  }

  const accepted = requests.filter((r) => r.status === 'accepted');
  const pending = requests.filter((r) => r.status === 'pending');
  const rejected = requests.filter((r) => r.status === 'rejected');

  function renderGroup(title: string, list: MyRequestJoinRow[]) {
    if (list.length === 0) return null;
    return (
      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold text-ink">
          {title} ({list.length})
        </h2>
        <ul className="space-y-3">
          {list.map((req) => {
            const ev = req.event!;
            const { day, month, time } = getTicketDateParts(
              ev.event_date,
              ev.event_time
            );
            const phone =
              req.status === 'accepted' ? hostPhoneMap.get(ev.host_id) : null;

            return (
              <li
                key={req.id}
                className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <Link
                  href={`/events/${ev.id}`}
                  className="flex items-center gap-4 min-w-0 flex-1"
                >
                  <div
                    className={`flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-xl font-mono tabular-nums ${
                      req.status === 'accepted'
                        ? 'bg-emerald-soft text-emerald-ink'
                        : req.status === 'pending'
                          ? 'bg-marigold-soft text-marigold-ink'
                          : 'bg-surface-muted text-ink-muted'
                    }`}
                  >
                    <span className="text-xl font-semibold leading-none">{day}</span>
                    <span className="text-[11px] font-semibold">{month}</span>
                  </div>

                  <div className="min-w-0">
                    <div className="text-xs text-ink-muted truncate">
                      {getCategoryLabel(ev.category)} · {time} · {ev.venue}
                    </div>
                    <h3 className="mt-0.5 font-display text-base font-semibold text-ink truncate">
                      {ev.title}
                    </h3>
                    <div className="text-xs text-ink-muted truncate">
                      Host: {ev.host?.full_name ?? 'NED Student'} ·{' '}
                      {getDepartmentShort(ev.host?.department ?? 'OTHER')} &apos;
                      {String(ev.host?.batch_year ?? 2024).slice(-2)}
                    </div>
                  </div>
                </Link>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {phone ? (
                    <WhatsAppButton
                      phoneE164={phone}
                      eventTitle={ev.title}
                      label="WhatsApp Chat"
                      compact
                    />
                  ) : (
                    <Link
                      href={`/events/${ev.id}`}
                      className="inline-flex min-h-[40px] items-center justify-center rounded-xl border border-border bg-surface px-3.5 text-xs font-semibold text-ink hover:bg-surface-muted"
                    >
                      Details
                    </Link>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">
          My Requests
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Jin events ke liye aap ne join request bheji — accepted hone pe WhatsApp button yahan dikhta hai.
        </p>
      </div>

      {requests.length === 0 ? (
        <EmptyState
          icon={<Inbox className="h-6 w-6" aria-hidden="true" />}
          title="Koi join request nahi bheji"
          description="Feed browse karo aur kisi bhi upcoming event pe 'Join Karo' dabao!"
          actionLabel="Feed Dekho"
          actionHref="/"
        />
      ) : (
        <div className="space-y-8">
          {renderGroup('Accepted', accepted)}
          {renderGroup('Pending', pending)}
          {renderGroup('Not Accepted', rejected)}
        </div>
      )}
    </div>
  );
}
