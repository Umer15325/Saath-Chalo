import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/env';
import { ProfileForm } from '@/components/auth/ProfileForm';
import { ThemeToggle } from '@/components/ui/ThemeToggle';

export const dynamic = 'force-dynamic';

export default async function OnboardingPage() {
  if (!isSupabaseConfigured()) {
    redirect('/login');
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !user.email) {
    redirect('/login');
  }

  const { data: existingProfile } = await supabase
    .from('profiles')
    .select('id')
    .eq('id', user.id)
    .maybeSingle();

  if (existingProfile) {
    redirect('/');
  }

  return (
    <div className="min-h-screen bg-canvas">
      <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-5 sm:px-6">
        <span className="font-display text-xl font-bold tracking-tight text-emerald">
          Saath Chalo
        </span>
        <ThemeToggle />
      </div>

      <main className="mx-auto max-w-2xl px-4 pb-16 pt-4 sm:px-6">
        <div className="rounded-2xl border border-border bg-surface p-6 sm:p-8">
          <p className="text-xs font-semibold text-marigold-ink">
            Ek chhota step aur
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-ink">
            Apni Campus Profile Complete Karo
          </h1>
          <p className="mt-1.5 text-sm text-ink-muted">
            Verified email: <span className="font-mono text-ink">{user.email}</span>
          </p>

          <div className="mt-6">
            <ProfileForm intent="onboarding" />
          </div>
        </div>
      </main>
    </div>
  );
}
