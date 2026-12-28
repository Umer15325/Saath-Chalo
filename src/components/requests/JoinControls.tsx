'use client';

import { useActionState, useState, useTransition } from 'react';
import {
  cancelJoinRequestAction,
  sendJoinRequestAction,
} from '@/lib/actions/requests';
import { INITIAL_ACTION_STATE, type JoinRequestStatus } from '@/lib/supabase/types';
import { InlineAlert } from '@/components/ui/States';

export function JoinEventControls({
  eventId,
  isFull,
  existingRequest,
  isUpcoming,
}: {
  eventId: string;
  isFull: boolean;
  isUpcoming: boolean;
  existingRequest: {
    id: string;
    status: JoinRequestStatus;
    note: string | null;
  } | null;
}) {
  const [state, formAction, isPending] = useActionState(
    sendJoinRequestAction,
    INITIAL_ACTION_STATE
  );
  const [isCancelling, startCancel] = useTransition();
  const [cancelMessage, setCancelMessage] = useState<string | null>(null);
  const [cancelError, setCancelError] = useState<string | null>(null);

  function handleCancel(requestId: string) {
    setCancelError(null);
    setCancelMessage(null);
    startCancel(async () => {
      const res = await cancelJoinRequestAction(requestId, eventId);
      if (res.status === 'error') {
        setCancelError(res.message ?? 'Cancel nahi ho saka.');
      } else {
        setCancelMessage(res.message ?? 'Request cancel ho gayi.');
      }
    });
  }

  if (existingRequest?.status === 'pending') {
    return (
      <div className="space-y-3 rounded-2xl border border-marigold/30 bg-marigold-soft p-4">
        <div className="text-sm font-semibold text-marigold-ink">
          Request bhej di — host ke jawab ka intezar hai
        </div>
        {existingRequest.note && (
          <p className="text-sm text-ink-muted">
            Tumhara note: &ldquo;{existingRequest.note}&rdquo;
          </p>
        )}
        {cancelError && <InlineAlert variant="error" message={cancelError} />}
        <button
          type="button"
          onClick={() => handleCancel(existingRequest.id)}
          disabled={isCancelling}
          className="inline-flex min-h-[42px] items-center justify-center rounded-xl border border-border bg-surface px-4 text-sm font-semibold text-ink hover:bg-surface-muted disabled:opacity-60 cursor-pointer"
        >
          {isCancelling ? 'Cancel ho rahi hai...' : 'Request Cancel Karo'}
        </button>
      </div>
    );
  }

  if (existingRequest?.status === 'accepted') {
    return (
      <div className="space-y-2 rounded-2xl border border-emerald/30 bg-emerald-soft p-4">
        <p className="text-sm font-semibold text-emerald-ink">
          Aap is event ke group mein shamil hain!
        </p>
        <p className="text-xs text-ink-muted">
          Neeche host ka WhatsApp chat button show ho raha hai — sirf aapko aur host ko visible hai.
        </p>
        {isUpcoming && (
          <button
            type="button"
            onClick={() => handleCancel(existingRequest.id)}
            disabled={isCancelling}
            className="mt-1 inline-flex min-h-[40px] items-center justify-center rounded-xl border border-border bg-surface px-3.5 text-xs font-semibold text-ink-muted hover:text-danger cursor-pointer"
          >
            {isCancelling ? 'Leaving...' : 'Group Chhor Do'}
          </button>
        )}
      </div>
    );
  }

  if (existingRequest?.status === 'rejected') {
    return (
      <InlineAlert
        variant="info"
        message="Host ne yeh request accept nahi ki. Koi baat nahi — feed pe aur events dekho!"
      />
    );
  }

  if (!isUpcoming) {
    return (
      <InlineAlert
        variant="info"
        message="Yeh event start ho chuka hai ya guzar gaya hai."
      />
    );
  }

  if (isFull) {
    return (
      <InlineAlert
        variant="info"
        message="Yeh group filhaal full ho chuka hai."
      />
    );
  }

  return (
    <form
      action={formAction}
      className="space-y-3 rounded-2xl border border-border bg-surface-muted/60 p-4"
    >
      <input type="hidden" name="event_id" value={eventId} />
      {state.status === 'error' && state.message && (
        <InlineAlert variant="error" message={state.message} />
      )}
      {state.status === 'success' && state.message && (
        <InlineAlert variant="success" message={state.message} />
      )}
      {cancelMessage && <InlineAlert variant="info" message={cancelMessage} />}

      <div>
        <label
          htmlFor="join-note"
          className="block text-sm font-semibold text-ink"
        >
          Chhota intro note <span className="font-normal text-ink-muted">(optional)</span>
        </label>
        <textarea
          id="join-note"
          name="note"
          rows={2}
          maxLength={280}
          placeholder="e.g. Main CIS 24 se hun, Gate 1 ke paas mil sakta hun."
          className="mt-1.5 w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/70 focus:border-emerald focus:outline-none"
        />
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="inline-flex min-h-[46px] w-full items-center justify-center rounded-xl bg-emerald px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-hover disabled:opacity-60 cursor-pointer sm:w-auto"
      >
        {isPending ? 'Request bhej rahe hain...' : 'Join Karo'}
      </button>
      <p className="text-xs text-ink-muted">
        Tumhara WhatsApp number sirf tab share hoga jab host request accept karega.
      </p>
    </form>
  );
}
