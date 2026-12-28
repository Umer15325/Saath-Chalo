'use client';

import { useActionState } from 'react';
import { saveProfileAction } from '@/lib/actions/auth';
import { BATCH_YEARS, NED_DEPARTMENTS } from '@/lib/constants';
import { INITIAL_ACTION_STATE } from '@/lib/supabase/types';
import { InlineAlert } from '@/components/ui/States';

export function ProfileForm({
  intent,
  initialValues,
}: {
  intent: 'onboarding' | 'update';
  initialValues?: {
    full_name?: string;
    department?: string;
    batch_year?: number;
    whatsapp_number?: string;
  };
}) {
  const [state, formAction, isPending] = useActionState(
    saveProfileAction,
    INITIAL_ACTION_STATE
  );

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="intent" value={intent} />

      {state.status === 'error' && state.message && (
        <InlineAlert variant="error" message={state.message} />
      )}
      {state.status === 'success' && state.message && (
        <InlineAlert variant="success" message={state.message} />
      )}

      <div>
        <label
          htmlFor="full_name"
          className="block text-sm font-semibold text-ink"
        >
          Poora naam
        </label>
        <input
          id="full_name"
          name="full_name"
          type="text"
          required
          minLength={2}
          maxLength={80}
          defaultValue={initialValues?.full_name ?? ''}
          placeholder="e.g. Ayesha Siddiqui"
          className="mt-1.5 min-h-[46px] w-full rounded-xl border border-border bg-canvas px-3.5 text-sm text-ink focus:border-emerald focus:outline-none"
        />
        {state.fieldErrors?.full_name && (
          <p className="mt-1 text-xs font-medium text-danger">
            {state.fieldErrors.full_name}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="department"
            className="block text-sm font-semibold text-ink"
          >
            Department
          </label>
          <select
            id="department"
            name="department"
            required
            defaultValue={initialValues?.department ?? 'CIS'}
            className="mt-1.5 min-h-[46px] w-full rounded-xl border border-border bg-canvas px-3.5 text-sm text-ink focus:border-emerald focus:outline-none"
          >
            {NED_DEPARTMENTS.map((d) => (
              <option key={d.code} value={d.code}>
                {d.label}
              </option>
            ))}
          </select>
          {state.fieldErrors?.department && (
            <p className="mt-1 text-xs font-medium text-danger">
              {state.fieldErrors.department}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="batch_year"
            className="block text-sm font-semibold text-ink"
          >
            Batch year
          </label>
          <select
            id="batch_year"
            name="batch_year"
            required
            defaultValue={initialValues?.batch_year ?? 2024}
            className="mt-1.5 min-h-[46px] w-full rounded-xl border border-border bg-canvas px-3.5 font-mono text-sm tabular-nums text-ink focus:border-emerald focus:outline-none"
          >
            {BATCH_YEARS.map((y) => (
              <option key={y} value={y}>
                Batch {y}
              </option>
            ))}
          </select>
          {state.fieldErrors?.batch_year && (
            <p className="mt-1 text-xs font-medium text-danger">
              {state.fieldErrors.batch_year}
            </p>
          )}
        </div>
      </div>

      <div>
        <label
          htmlFor="whatsapp_number"
          className="block text-sm font-semibold text-ink"
        >
          WhatsApp number
        </label>
        <input
          id="whatsapp_number"
          name="whatsapp_number"
          type="tel"
          required
          inputMode="tel"
          defaultValue={initialValues?.whatsapp_number ?? ''}
          placeholder="0300-1234567"
          className="mt-1.5 min-h-[46px] w-full rounded-xl border border-border bg-canvas px-3.5 font-mono text-sm tabular-nums text-ink focus:border-emerald focus:outline-none"
        />
        <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
          Yeh number private rehta hai. Sirf accepted join requests ke host aur member ek dusre ka number dekh sakte hain.
        </p>
        {state.fieldErrors?.whatsapp_number && (
          <p className="mt-1 text-xs font-medium text-danger">
            {state.fieldErrors.whatsapp_number}
          </p>
        )}
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="inline-flex min-h-[46px] w-full items-center justify-center rounded-xl bg-emerald px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-hover disabled:opacity-60 cursor-pointer sm:w-auto"
      >
        {isPending
          ? 'Save ho raha hai...'
          : intent === 'onboarding'
            ? 'Profile Save Karo & Feed Dekho'
            : 'Changes Save Karo'}
      </button>
    </form>
  );
}
