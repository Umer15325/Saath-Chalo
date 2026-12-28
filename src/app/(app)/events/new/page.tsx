import { requireProfile } from '@/lib/auth';
import { createEventAction } from '@/lib/actions/events';
import { EventForm } from '@/components/events/EventForm';
import { InlineAlert } from '@/components/ui/States';

export const dynamic = 'force-dynamic';

export default async function NewEventPage() {
  const ctx = await requireProfile();

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">
          Naya Event Post Karo
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Batao kis event pe ja rahe ho — interested students join request bhejenge.
        </p>
      </div>

      {ctx.profile.is_suspended ? (
        <InlineAlert
          variant="error"
          message="Account suspended hone ki wajah se aap abhi event post nahi kar sakte."
        />
      ) : (
        <EventForm
          action={createEventAction}
          submitLabel="Event Post Karo"
          cancelHref="/"
        />
      )}
    </div>
  );
}
