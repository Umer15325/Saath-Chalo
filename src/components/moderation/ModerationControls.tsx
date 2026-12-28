'use client';

import { useActionState, useState, useTransition } from 'react';
import { Ban, Flag, ShieldAlert, X } from 'lucide-react';
import { REPORT_REASONS } from '@/lib/constants';
import {
  adminSetEventStatusAction,
  adminSetUserSuspendedAction,
  adminUpdateReportStatusAction,
  blockUserAction,
  submitReportAction,
  unblockUserAction,
} from '@/lib/actions/moderation';
import { INITIAL_ACTION_STATE } from '@/lib/supabase/types';
import { InlineAlert } from '@/components/ui/States';

export function ReportDialog({
  targetType,
  targetId,
  label = 'Report',
}: {
  targetType: 'event' | 'user';
  targetId: string;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const [state, formAction, isPending] = useActionState(
    submitReportAction,
    INITIAL_ACTION_STATE
  );

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-border bg-surface px-3.5 text-sm font-medium text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink cursor-pointer whitespace-nowrap"
      >
        <Flag className="h-4 w-4" aria-hidden="true" />
        <span>{label}</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Submit report"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-t-3xl border border-border bg-surface p-5 sm:rounded-2xl sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-lg font-semibold text-ink">
                {targetType === 'event' ? 'Event Report Karo' : 'User Report Karo'}
              </h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close dialog"
                className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-ink-muted hover:bg-surface-muted hover:text-ink cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            {state.status === 'success' ? (
              <div className="mt-4 space-y-4">
                <InlineAlert
                  variant="success"
                  message={state.message ?? 'Report bhej di gayi hai.'}
                />
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-emerald px-4 text-sm font-semibold text-white cursor-pointer"
                >
                  Theek hai
                </button>
              </div>
            ) : (
              <form action={formAction} className="mt-4 space-y-4">
                <input type="hidden" name="target_type" value={targetType} />
                <input type="hidden" name="target_id" value={targetId} />

                {state.status === 'error' && state.message && (
                  <InlineAlert variant="error" message={state.message} />
                )}

                <div>
                  <label
                    htmlFor="report-reason"
                    className="block text-sm font-semibold text-ink"
                  >
                    Wajah select karo
                  </label>
                  <select
                    id="report-reason"
                    name="reason"
                    required
                    defaultValue="spam"
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-border bg-canvas px-3 text-sm text-ink focus:border-emerald focus:outline-none"
                  >
                    {REPORT_REASONS.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="report-details"
                    className="block text-sm font-semibold text-ink"
                  >
                    Extra detail <span className="font-normal text-ink-muted">(optional)</span>
                  </label>
                  <textarea
                    id="report-details"
                    name="details"
                    rows={3}
                    maxLength={500}
                    placeholder="Kya masla hua? Thora explain kar do..."
                    className="mt-1.5 w-full rounded-xl border border-border bg-canvas px-3 py-2.5 text-sm text-ink placeholder:text-ink-muted/70 focus:border-emerald focus:outline-none"
                  />
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-xl border border-border bg-surface text-sm font-semibold text-ink hover:bg-surface-muted cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isPending}
                    className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-xl bg-danger text-sm font-semibold text-white hover:opacity-90 disabled:opacity-60 cursor-pointer"
                  >
                    {isPending ? 'Bhej rahe hain...' : 'Submit Report'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}

export function BlockButton({
  targetUserId,
  targetName,
  compact = false,
}: {
  targetUserId: string;
  targetName: string;
  compact?: boolean;
}) {
  const [confirming, setConfirming] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleBlock() {
    startTransition(async () => {
      const res = await blockUserAction(targetUserId);
      setMessage(res.message ?? null);
      setConfirming(false);
    });
  }

  if (message) {
    return <span className="text-xs font-medium text-ink-muted">{message}</span>;
  }

  if (confirming) {
    return (
      <div className="inline-flex flex-wrap items-center gap-1.5">
        <span className="text-xs text-danger font-medium">
          Block {targetName}?
        </span>
        <button
          type="button"
          disabled={isPending}
          onClick={handleBlock}
          className="min-h-[36px] rounded-lg bg-danger px-2.5 text-xs font-semibold text-white cursor-pointer"
        >
          {isPending ? '...' : 'Haan'}
        </button>
        <button
          type="button"
          onClick={() => setConfirming(false)}
          className="min-h-[36px] rounded-lg border border-border px-2.5 text-xs font-semibold text-ink cursor-pointer"
        >
          Nahi
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setConfirming(true)}
      className={`inline-flex items-center justify-center gap-1.5 rounded-xl border border-border bg-surface font-medium text-ink-muted transition-colors hover:border-danger/40 hover:text-danger cursor-pointer whitespace-nowrap ${
        compact ? 'min-h-[40px] px-3 text-xs' : 'min-h-[42px] px-3.5 text-sm'
      }`}
    >
      <Ban className="h-3.5 w-3.5" aria-hidden="true" />
      <span>Block</span>
    </button>
  );
}

export function UnblockButton({ targetUserId }: { targetUserId: string }) {
  const [isPending, startTransition] = useTransition();
  return (
    <button
      type="button"
      disabled={isPending}
      onClick={() => startTransition(async () => { await unblockUserAction(targetUserId); })}
      className="inline-flex min-h-[40px] items-center justify-center rounded-xl border border-border bg-surface px-3.5 text-xs font-semibold text-ink hover:bg-surface-muted disabled:opacity-60 cursor-pointer"
    >
      {isPending ? '...' : 'Unblock'}
    </button>
  );
}

export interface AdminReportItem {
  id: string;
  target_type: 'event' | 'user';
  target_event_id: string | null;
  target_event_title: string | null;
  target_event_status: string | null;
  target_user_id: string | null;
  target_user_name: string | null;
  target_user_suspended: boolean;
  reporter_name: string;
  reason: string;
  details: string | null;
  status: 'open' | 'resolved' | 'dismissed';
  created_at: string;
}

export function AdminReportsTable({
  reports,
}: {
  reports: AdminReportItem[];
}) {
  const [feedback, setFeedback] = useState<{ variant: 'success' | 'error'; message: string } | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  function run(id: string, fn: () => Promise<{ status: 'idle' | 'success' | 'error'; message?: string }>) {
    setFeedback(null);
    setPendingId(id);
    startTransition(async () => {
      const res = await fn();
      setPendingId(null);
      if (res.message) {
        setFeedback({
          variant: res.status === 'error' ? 'error' : 'success',
          message: res.message,
        });
      }
    });
  }

  return (
    <div className="space-y-4">
      {feedback && (
        <InlineAlert variant={feedback.variant} message={feedback.message} />
      )}

      <ul className="space-y-3">
        {reports.map((report) => {
          const isBusy = pendingId === report.id;
          return (
            <li
              key={report.id}
              className="rounded-2xl border border-border bg-surface p-4 sm:p-5"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                    <span className="inline-flex items-center gap-1 font-semibold text-ink">
                      <ShieldAlert className="h-3.5 w-3.5 text-marigold" aria-hidden="true" />
                      {report.target_type === 'event' ? 'Event report' : 'User report'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{report.reason.replace('_', ' ')}</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        report.status === 'open'
                          ? 'font-semibold text-marigold-ink'
                          : report.status === 'resolved'
                            ? 'font-semibold text-emerald-ink'
                            : 'text-ink-muted'
                      }
                    >
                      {report.status}
                    </span>
                  </div>

                  <p className="font-display text-base font-semibold text-ink">
                    {report.target_type === 'event'
                      ? report.target_event_title ?? 'Deleted event'
                      : report.target_user_name ?? 'Unknown user'}
                  </p>
                  <p className="text-xs text-ink-muted">
                    Reported by {report.reporter_name}
                  </p>
                  {report.details && (
                    <p className="mt-1.5 text-sm leading-relaxed text-ink">
                      {report.details}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 shrink-0">
                  {report.target_type === 'event' && report.target_event_id && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        run(report.id, () =>
                          adminSetEventStatusAction(
                            report.target_event_id!,
                            report.target_event_status === 'removed'
                              ? 'active'
                              : 'removed'
                          )
                        )
                      }
                      className="inline-flex min-h-[40px] items-center justify-center rounded-xl border border-danger/40 bg-surface px-3.5 text-xs font-semibold text-danger hover:bg-danger-soft disabled:opacity-50 cursor-pointer"
                    >
                      {report.target_event_status === 'removed'
                        ? 'Restore Post'
                        : 'Remove Post'}
                    </button>
                  )}

                  {report.target_type === 'user' && report.target_user_id && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        run(report.id, () =>
                          adminSetUserSuspendedAction(
                            report.target_user_id!,
                            !report.target_user_suspended
                          )
                        )
                      }
                      className="inline-flex min-h-[40px] items-center justify-center rounded-xl border border-danger/40 bg-surface px-3.5 text-xs font-semibold text-danger hover:bg-danger-soft disabled:opacity-50 cursor-pointer"
                    >
                      {report.target_user_suspended
                        ? 'Unsuspend User'
                        : 'Suspend User'}
                    </button>
                  )}

                  {report.status === 'open' && (
                    <>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          run(report.id, () =>
                            adminUpdateReportStatusAction(report.id, 'resolved')
                          )
                        }
                        className="inline-flex min-h-[40px] items-center justify-center rounded-xl bg-emerald px-3.5 text-xs font-semibold text-white hover:bg-emerald-hover disabled:opacity-50 cursor-pointer"
                      >
                        Resolve
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          run(report.id, () =>
                            adminUpdateReportStatusAction(report.id, 'dismissed')
                          )
                        }
                        className="inline-flex min-h-[40px] items-center justify-center rounded-xl border border-border bg-surface px-3.5 text-xs font-semibold text-ink hover:bg-surface-muted disabled:opacity-50 cursor-pointer"
                      >
                        Dismiss
                      </button>
                    </>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
