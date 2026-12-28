'use client';

import { useActionState, useState } from 'react';
import { sendLoginOtpAction, verifyLoginOtpAction } from '@/lib/actions/auth';
import { INITIAL_ACTION_STATE } from '@/lib/supabase/types';
import { InlineAlert } from '@/components/ui/States';

export function LoginForm({
  primaryDomain,
  devOverrideEnabled,
  supabaseConfigured,
}: {
  primaryDomain: string;
  devOverrideEnabled: boolean;
  supabaseConfigured: boolean;
}) {
  const [email, setEmail] = useState('');
  const [sendState, sendAction, isSending] = useActionState(
    sendLoginOtpAction,
    INITIAL_ACTION_STATE
  );
  const [verifyState, verifyAction, isVerifying] = useActionState(
    verifyLoginOtpAction,
    INITIAL_ACTION_STATE
  );

  const showOtpStep = sendState.status === 'success';

  return (
    <div className="space-y-5">
      {!supabaseConfigured && (
        <InlineAlert
          variant="info"
          message="Setup note: .env.local mein NEXT_PUBLIC_SUPABASE_URL aur NEXT_PUBLIC_SUPABASE_ANON_KEY add karne ke baad email login start hoga. README.md mein steps hain."
        />
      )}

      {devOverrideEnabled && (
        <InlineAlert
          variant="info"
          message="Dev mode active: local testing ke liye DEV_ALLOWED_EMAIL_DOMAINS bhi allowed hain. Production (Vercel) par sirf NED email chalegi."
        />
      )}

      <form action={sendAction} className="space-y-4">
        {sendState.status === 'error' && sendState.message && (
          <InlineAlert variant="error" message={sendState.message} />
        )}
        {sendState.status === 'success' && sendState.message && (
          <InlineAlert variant="success" message={sendState.message} />
        )}

        <div>
          <label
            htmlFor="login-email"
            className="block text-sm font-semibold text-ink"
          >
            University email
          </label>
          <input
            id="login-email"
            name="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={`name${primaryDomain}`}
            className="mt-1.5 min-h-[48px] w-full rounded-xl border border-border bg-canvas px-4 text-sm text-ink placeholder:text-ink-muted/70 focus:border-emerald focus:outline-none"
          />
          <p className="mt-1.5 text-xs text-ink-muted">
            Sirf <span className="font-mono text-ink">{primaryDomain}</span> email se verify hota hai.
          </p>
        </div>

        <button
          type="submit"
          disabled={isSending || !supabaseConfigured}
          className="inline-flex min-h-[48px] w-full items-center justify-center rounded-xl bg-emerald px-5 text-sm font-semibold text-white transition-colors hover:bg-emerald-hover disabled:opacity-50 cursor-pointer"
        >
          {isSending
            ? 'Code bhej rahe hain...'
            : showOtpStep
              ? 'Dobara Code / Link Bhejo'
              : 'Verification Link & Code Bhejo'}
        </button>
      </form>

      {showOtpStep && (
        <form
          action={verifyAction}
          className="space-y-3 border-t border-dashed border-border pt-5"
        >
          <input type="hidden" name="email" value={email} />
          {verifyState.status === 'error' && verifyState.message && (
            <InlineAlert variant="error" message={verifyState.message} />
          )}

          <div>
            <label
              htmlFor="login-otp"
              className="block text-sm font-semibold text-ink"
            >
              6-digit code <span className="font-normal text-ink-muted">(ya email link pe click karo)</span>
            </label>
            <input
              id="login-otp"
              name="token"
              type="text"
              inputMode="numeric"
              pattern="\d{6}"
              maxLength={6}
              required
              placeholder="123456"
              className="mt-1.5 min-h-[48px] w-full rounded-xl border border-border bg-canvas px-4 text-center font-mono text-lg tracking-[0.35em] text-ink tabular-nums focus:border-emerald focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={isVerifying}
            className="inline-flex min-h-[46px] w-full items-center justify-center rounded-xl bg-marigold px-5 text-sm font-semibold text-white transition-opacity hover:opacity-95 disabled:opacity-50 cursor-pointer"
          >
            {isVerifying ? 'Verify ho raha hai...' : 'Verify & Continue'}
          </button>
        </form>
      )}
    </div>
  );
}
