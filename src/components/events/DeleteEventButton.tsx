'use client';

import { useState, useTransition } from 'react';
import { Trash2 } from 'lucide-react';
import { deleteEventAction } from '@/lib/actions/events';
import { InlineAlert } from '@/components/ui/States';

export function DeleteEventButton({ eventId }: { eventId: string }) {
  const [confirming, setConfirming] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleDelete() {
    setErrorMsg(null);
    startTransition(async () => {
      const res = await deleteEventAction(eventId);
      if (res?.status === 'error') {
        setErrorMsg(res.message ?? 'Event delete nahi ho saka.');
      }
    });
  }

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-danger/40 bg-surface px-4 text-sm font-semibold text-danger transition-colors hover:bg-danger-soft cursor-pointer whitespace-nowrap"
      >
        <Trash2 className="h-4 w-4" aria-hidden="true" />
        <span>Delete Event</span>
      </button>
    );
  }

  return (
    <div className="space-y-3 rounded-2xl border border-danger/40 bg-danger-soft p-4">
      <p className="text-sm font-medium text-danger">
        Pakka delete karna hai? Saari join requests aur notifications bhi hat jayengi.
      </p>
      {errorMsg && <InlineAlert variant="error" message={errorMsg} />}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={handleDelete}
          disabled={isPending}
          className="inline-flex min-h-[42px] items-center justify-center rounded-xl bg-danger px-4 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60 cursor-pointer"
        >
          {isPending ? 'Deleting...' : 'Haan, Delete Karo'}
        </button>
        <button
          type="button"
          onClick={() => setConfirming(false)}
          disabled={isPending}
          className="inline-flex min-h-[42px] items-center justify-center rounded-xl border border-border bg-surface px-4 text-sm font-semibold text-ink hover:bg-surface-muted cursor-pointer"
        >
          Nahi, Rehne Do
        </button>
      </div>
    </div>
  );
}
