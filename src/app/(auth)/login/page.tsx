import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getAllowedEmailConfig, isSupabaseConfigured } from '@/lib/env';
import { LoginForm } from '@/components/auth/LoginForm';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { InlineAlert } from '@/components/ui/States';

export const dynamic = 'force-dynamic';

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const supabaseConfigured = isSupabaseConfigured();

  if (supabaseConfigured) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      redirect('/');
    }
  }

  const params = await searchParams;
  const { primaryDomain, devOverrideEnabled } = getAllowedEmailConfig();

  return (
    <div className="min-h-screen bg-canvas">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-5 sm:px-6">
        <span className="font-display text-xl font-bold tracking-tight text-emerald">
          Saath Chalo
        </span>
        <ThemeToggle />
      </div>

      <main className="mx-auto grid max-w-5xl grid-cols-1 items-center gap-10 px-4 pb-16 pt-6 sm:px-6 lg:grid-cols-2 lg:gap-14 lg:pt-12">
        {/* Left: Campus intro + sample ticket visual */}
        <section className="space-y-6">
          <div className="space-y-3">
            <p className="text-sm font-semibold text-marigold-ink">
              NED University · Karachi
            </p>
            <h1 className="font-display text-3xl font-bold leading-tight text-ink sm:text-5xl [text-wrap:balance]">
              Campus events mein akele kyun jana?
            </h1>
            <p className="max-w-lg text-base leading-relaxed text-ink-muted">
              Qawali nights, tech talks, sports matches aur society events ke liye apne hi NED fellows ke saath group banao. WhatsApp number tabhi share hota hai jab host request accept kare.
            </p>
          </div>

          {/* Static preview ticket — illustrates the ticket card aesthetic */}
          <div
            aria-hidden="true"
            className="flex flex-col overflow-hidden rounded-2xl border border-border bg-surface sm:flex-row max-w-md"
          >
            <div className="flex items-center justify-between gap-2 bg-marigold-soft px-4 py-3 text-marigold-ink sm:w-24 sm:flex-col sm:justify-center ticket-perf-h sm:border-b-0 sm:border-r sm:border-dashed sm:border-border">
              <div className="flex items-baseline gap-1 sm:flex-col sm:items-center sm:gap-0">
                <span className="font-mono text-2xl font-semibold tabular-nums">14</span>
                <span className="font-mono text-xs font-semibold">FEB</span>
              </div>
              <span className="font-mono text-[11px] tabular-nums">6:30 PM</span>
            </div>
            <div className="flex-1 p-4">
              <div className="text-xs text-ink-muted">
                <span className="font-medium text-ink">Qawali</span> · Main Auditorium
              </div>
              <div className="mt-1 font-display text-base font-semibold text-ink">
                Annual Qawali Night — front row gang
              </div>
              <div className="mt-1 text-xs text-ink-muted">
                Bilal Ahmed · CIS &apos;24
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-border pt-2.5">
                <span className="font-mono text-xs text-ink-muted tabular-nums">
                  3 / 5 joined
                </span>
                <span className="rounded-lg bg-emerald-soft px-3 py-1 text-xs font-semibold text-emerald-ink">
                  Accepted
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Right: Auth card */}
        <section className="rounded-2xl border border-border bg-surface p-6 sm:p-8">
          <h2 className="font-display text-xl font-bold text-ink">
            NED Email se Sign In
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            No password required — hum magic link aur 6-digit code email karenge.
          </p>

          <div className="mt-5 space-y-4">
            {params.error === 'auth_callback' && (
              <InlineAlert
                variant="error"
                message="Verification link expire ho gaya ya invalid hai. Dobara email mangwao."
              />
            )}

            <LoginForm
              primaryDomain={primaryDomain}
              devOverrideEnabled={devOverrideEnabled}
              supabaseConfigured={supabaseConfigured}
            />
          </div>
        </section>
      </main>
    </div>
  );
}
