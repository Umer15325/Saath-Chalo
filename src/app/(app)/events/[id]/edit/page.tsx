import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { requireProfile } from '@/lib/auth';
import { updateEventAction } from '@/lib/actions/events';
import { uuidSchema } from '@/lib/validation';
import type { EventRow } from '@/lib/supabase/types';
import { EventForm } from '@/components/events/EventForm';
import { DeleteEventButton } from '@/components/events/DeleteEventButton';

export const dynamic = 'force-dynamic';

export default async function EditEventPage({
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
    .select('*')
    .eq('id', id)
    .maybeSingle<EventRow>();

  if (!event) {
    notFound();
  }

  if (event.host_id !== ctx.userId) {
    redirect(`/events/${id}`);
  }

  const boundUpdateAction = updateEventAction.bind(null, event.id);

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <Link
        href={`/events/${event.id}`}
        className="inline-flex min-h-[40px] items-center gap-1.5 text-sm font-medium text-ink-muted hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Wapas Event pe</span>
      </Link>

      <div>
        <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">
          Event Edit Karo
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Time, venue ya group size update karo — ya event delete kar do.
        </p>
      </div>

      <EventForm
        action={boundUpdateAction}
        initialValues={{
          title: event.title,
          category: event.category,
          event_date: event.event_date,
          event_time: event.event_time,
          venue: event.venue,
          description: event.description,
          max_group_size: event.max_group_size,
        }}
        submitLabel="Updates Save Karo"
        cancelHref={`/events/${event.id}`}
      />

      <div className="pt-2">
        <DeleteEventButton eventId={event.id} />
      </div>
    </div>
  );
}
