'use client';

import { useActionState } from 'react';
import Link from 'next/link';
import { EVENT_CATEGORIES } from '@/lib/constants';
import { getTodayDateInputPkt } from '@/lib/datetime';
import { INITIAL_ACTION_STATE, type ActionState } from '@/lib/supabase/types';
import { InlineAlert } from '@/components/ui/States';

interface EventFormValues {
  title?: string;
  category?: string;
  event_date?: string;
  event_time?: string;
  venue?: string;
  description?: string;
  max_group_size?: number | null;
}

export function EventForm({
  action,
  initialValues,
  submitLabel,
  cancelHref,
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  initialValues?: EventFormValues;
  submitLabel: string;
  cancelHref: string;
}) {
  const [state, formAction, isPending] = useActionState(
    action,
    INITIAL_ACTION_STATE
  );

  const minDate = getTodayDateInputPkt();
  const defaultTime = initialValues?.event_time
    ? initialValues.event_time.slice(0, 5)
    : '18:00';

  return (
    <form
      action={formAction}
      className="space-y-5 rounded-2xl border border-border bg-surface p-5 sm:p-7"
    >
      {state.status === 'error' && state.message && (
        <InlineAlert variant="error" message={state.message} />
      )}

      <div>
        <label
          htmlFor="title"
          className="block text-sm font-semibold text-ink"
        >
          Event ka title
        </label>
        <input
          id="title"
          name="title"
          type="text"
          required
          minLength={4}
          maxLength={100}
          defaultValue={initialValues?.title ?? ''}
          placeholder="e.g. NED Annual Qawali Night — group banayein!"
          className="mt-1.5 min-h-[46px] w-full rounded-xl border border-border bg-canvas px-3.5 text-sm text-ink placeholder:text-ink-muted/70 focus:border-emerald focus:outline-none"
        />
        {state.fieldErrors?.title && (
          <p className="mt-1 text-xs font-medium text-danger">
            {state.fieldErrors.title}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="category"
            className="block text-sm font-semibold text-ink"
          >
            Category
          </label>
          <select
            id="category"
            name="category"
            required
            defaultValue={initialValues?.category ?? 'qawali'}
            className="mt-1.5 min-h-[46px] w-full rounded-xl border border-border bg-canvas px-3.5 text-sm text-ink focus:border-emerald focus:outline-none"
          >
            {EVENT_CATEGORIES.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.label}
              </option>
            ))}
          </select>
          {state.fieldErrors?.category && (
            <p className="mt-1 text-xs font-medium text-danger">
              {state.fieldErrors.category}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="max_group_size"
            className="block text-sm font-semibold text-ink"
          >
            Max group size <span className="font-normal text-ink-muted">(optional)</span>
          </label>
          <input
            id="max_group_size"
            name="max_group_size"
            type="number"
            min={1}
            max={50}
            inputMode="numeric"
            defaultValue={initialValues?.max_group_size ?? ''}
            placeholder="Khali chhoro agar open group hai"
            className="mt-1.5 min-h-[46px] w-full rounded-xl border border-border bg-canvas px-3.5 text-sm font-mono tabular-nums text-ink placeholder:font-sans placeholder:text-ink-muted/70 focus:border-emerald focus:outline-none"
          />
          {state.fieldErrors?.max_group_size && (
            <p className="mt-1 text-xs font-medium text-danger">
              {state.fieldErrors.max_group_size}
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="event_date"
            className="block text-sm font-semibold text-ink"
          >
            Date (Karachi)
          </label>
          <input
            id="event_date"
            name="event_date"
            type="date"
            required
            min={minDate}
            defaultValue={initialValues?.event_date ?? minDate}
            className="mt-1.5 min-h-[46px] w-full rounded-xl border border-border bg-canvas px-3.5 text-sm font-mono tabular-nums text-ink focus:border-emerald focus:outline-none"
          />
          {state.fieldErrors?.event_date && (
            <p className="mt-1 text-xs font-medium text-danger">
              {state.fieldErrors.event_date}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="event_time"
            className="block text-sm font-semibold text-ink"
          >
            Time (PKT)
          </label>
          <input
            id="event_time"
            name="event_time"
            type="time"
            required
            defaultValue={defaultTime}
            className="mt-1.5 min-h-[46px] w-full rounded-xl border border-border bg-canvas px-3.5 text-sm font-mono tabular-nums text-ink focus:border-emerald focus:outline-none"
          />
          {state.fieldErrors?.event_time && (
            <p className="mt-1 text-xs font-medium text-danger">
              {state.fieldErrors.event_time}
            </p>
          )}
        </div>
      </div>

      <div>
        <label
          htmlFor="venue"
          className="block text-sm font-semibold text-ink"
        >
          Venue / Meeting point
        </label>
        <input
          id="venue"
          name="venue"
          type="text"
          required
          minLength={3}
          maxLength={120}
          defaultValue={initialValues?.venue ?? ''}
          placeholder="e.g. Main Auditorium gate, NED Sports Ground, DMS"
          className="mt-1.5 min-h-[46px] w-full rounded-xl border border-border bg-canvas px-3.5 text-sm text-ink placeholder:text-ink-muted/70 focus:border-emerald focus:outline-none"
        />
        {state.fieldErrors?.venue && (
          <p className="mt-1 text-xs font-medium text-danger">
            {state.fieldErrors.venue}
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor="description"
          className="block text-sm font-semibold text-ink"
        >
          Plan / Details
        </label>
        <textarea
          id="description"
          name="description"
          rows={4}
          required
          minLength={10}
          maxLength={1000}
          defaultValue={initialValues?.description ?? ''}
          placeholder="Thora plan batao: kahan milenge, entry ticket chahiye ya free hai, wapsi ka plan kya hai..."
          className="mt-1.5 w-full rounded-xl border border-border bg-canvas px-3.5 py-3 text-sm leading-relaxed text-ink placeholder:text-ink-muted/70 focus:border-emerald focus:outline-none"
        />
        {state.fieldErrors?.description && (
          <p className="mt-1 text-xs font-medium text-danger">
            {state.fieldErrors.description}
          </p>
        )}
      </div>

      <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
        <Link
          href={cancelHref}
          className="inline-flex min-h-[46px] items-center justify-center rounded-xl border border-border bg-surface px-5 text-sm font-semibold text-ink hover:bg-surface-muted transition-colors"
        >
          Cancel
        </Link>
        <button
          type="submit"
          disabled={isPending}
          className="inline-flex min-h-[46px] items-center justify-center rounded-xl bg-emerald px-6 text-sm font-semibold text-white hover:bg-emerald-hover transition-colors disabled:opacity-60 cursor-pointer"
        >
          {isPending ? 'Save ho raha hai...' : submitLabel}
        </button>
      </div>
    </form>
  );
}
