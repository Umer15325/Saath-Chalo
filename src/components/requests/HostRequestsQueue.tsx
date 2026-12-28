'use client';

import { useState, useTransition } from 'react';
import { Check, X } from 'lucide-react';
import { getDepartmentShort } from '@/lib/constants';
import { respondToJoinRequestAction } from '@/lib/actions/requests';
import { WhatsAppButton } from '@/components/requests/WhatsAppButton';
import { InlineAlert } from '@/components/ui/States';
import { BlockButton } from '@/components/moderation/ModerationControls';

export interface HostRequestItem {
  id: string;
  requester_id: string;
  requester_name: string;
  requester_department: string;
  requester_batch: number;
  note: string | null;
  status: 'pending' | 'accepted' | 'rejected' | 'cancelled';
  whatsapp_number: string | null;
}

export function HostRequestsQueue({
  eventId,
  eventTitle,
  requests,
  isFull,
}: {
  eventId: string;
  eventTitle: string;
  requests: HostRequestItem[];
  isFull: boolean;
}) {
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  function handleRespond(requestId: string, decision: 'accepted' | 'rejected') {
    setError(null);
    setFeedback(null);
    setPendingId(requestId);
    startTransition(async () => {
      const res = await respondToJoinRequestAction(requestId, decision, eventId);
      setPendingId(null);
      if (res.status === 'error') {
        setError(res.message ?? 'Action fail ho gaya.');
      } else {
        setFeedback(res.message ?? null);
      }
    });
  }

  const pending = requests.filter((r) => r.status === 'pending');
  const accepted = requests.filter((r) => r.status === 'accepted');
  const rejected = requests.filter((r) => r.status === 'rejected');

  return (
    <div className="space-y-6">
      {error && <InlineAlert variant="error" message={error} />}
      {feedback && <InlineAlert variant="success" message={feedback} />}

      {/* Pending Requests */}
      <section className="space-y-3">
        <h3 className="font-display text-base font-semibold text-ink">
          Pending Requests ({pending.length})
        </h3>
        {pending.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border bg-surface-muted/40 px-4 py-5 text-sm text-ink-muted">
            Abhi koi nayi join request nahi aayi.
          </p>
        ) : (
          <ul className="divide-y divide-border rounded-2xl border border-border bg-surface">
            {pending.map((req) => (
              <li
                key={req.id}
                className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-ink">
                    {req.requester_name}
                  </div>
                  <div className="text-xs text-ink-muted">
                    {getDepartmentShort(req.requester_department)} &apos;
                    {String(req.requester_batch).slice(-2)}
                  </div>
                  {req.note && (
                    <p className="mt-1.5 text-sm text-ink-muted">
                      &ldquo;{req.note}&rdquo;
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={pendingId === req.id || isFull}
                    onClick={() => handleRespond(req.id, 'accepted')}
                    className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-emerald px-4 text-sm font-semibold text-white hover:bg-emerald-hover disabled:opacity-50 cursor-pointer"
                  >
                    <Check className="h-4 w-4" aria-hidden="true" />
                    <span>{isFull ? 'Full' : 'Accept'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={pendingId === req.id}
                    onClick={() => handleRespond(req.id, 'rejected')}
                    className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-border bg-surface px-3.5 text-sm font-semibold text-ink hover:bg-surface-muted disabled:opacity-50 cursor-pointer"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                    <span>Reject</span>
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Accepted Members (with private WhatsApp button) */}
      <section className="space-y-3">
        <h3 className="font-display text-base font-semibold text-ink">
          Accepted Members ({accepted.length})
        </h3>
        {accepted.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border bg-surface-muted/40 px-4 py-5 text-sm text-ink-muted">
            Jaise hi aap kisi ko accept karoge, unka WhatsApp button yahan aa jayega.
          </p>
        ) : (
          <ul className="divide-y divide-border rounded-2xl border border-border bg-surface">
            {accepted.map((req) => (
              <li
                key={req.id}
                className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="font-semibold text-ink">
                    {req.requester_name}
                  </div>
                  <div className="text-xs text-ink-muted">
                    {getDepartmentShort(req.requester_department)} &apos;
                    {String(req.requester_batch).slice(-2)}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {req.whatsapp_number ? (
                    <WhatsAppButton
                      phoneE164={req.whatsapp_number}
                      eventTitle={eventTitle}
                      label="Chat"
                      compact
                    />
                  ) : (
                    <span className="text-xs text-ink-muted">
                      Number hidden
                    </span>
                  )}
                  <BlockButton
                    targetUserId={req.requester_id}
                    targetName={req.requester_name}
                    compact
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {rejected.length > 0 && (
        <p className="text-xs text-ink-muted">
          {rejected.length} request{rejected.length > 1 ? 's' : ''} rejected.
        </p>
      )}
    </div>
  );
}
