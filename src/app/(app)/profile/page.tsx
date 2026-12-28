import Link from 'next/link';
import { LogOut, ShieldCheck } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { requireProfile } from '@/lib/auth';
import { signOutAction } from '@/lib/actions/auth';
import { getDepartmentShort } from '@/lib/constants';
import { ProfileForm } from '@/components/auth/ProfileForm';
import { ThemeToggle } from '@/components/ui/ThemeToggle';
import { UnblockButton } from '@/components/moderation/ModerationControls';

export const dynamic = 'force-dynamic';

interface BlockedRow {
  blocked_id: string;
  blocked: {
    full_name: string;
    department: string;
    batch_year: number;
  } | null;
}

export default async function ProfilePage() {
  const ctx = await requireProfile();
  const supabase = await createClient();

  const [{ data: contact }, { data: blockedRows }] = await Promise.all([
    supabase
      .from('profile_contacts')
      .select('whatsapp_number')
      .eq('user_id', ctx.userId)
      .maybeSingle<{ whatsapp_number: string }>(),
    supabase
      .from('blocks')
      .select(
        `
        blocked_id,
        blocked:profiles!blocks_blocked_id_fkey (
          full_name,
          department,
          batch_year
        )
      `
      )
      .eq('blocker_id', ctx.userId)
      .returns<BlockedRow[]>(),
  ]);

  const blockedUsers = blockedRows ?? [];

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">
            Profile & Settings
          </h1>
          <p className="mt-1 font-mono text-xs text-ink-muted">{ctx.email}</p>
        </div>

        <div className="flex items-center gap-2">
          <ThemeToggle showLabel />
          <form action={signOutAction}>
            <button
              type="submit"
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 text-sm font-medium text-ink-muted hover:text-danger transition-colors cursor-pointer"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Log out</span>
            </button>
          </form>
        </div>
      </div>

      {ctx.isAdmin && (
        <Link
          href="/admin"
          className="flex items-center justify-between rounded-2xl border border-emerald/30 bg-emerald-soft px-5 py-4 text-sm font-semibold text-emerald-ink hover:opacity-95"
        >
          <span className="inline-flex items-center gap-2">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            Admin Moderation Panel kholo
          </span>
          <span aria-hidden="true">→</span>
        </Link>
      )}

      <section className="rounded-2xl border border-border bg-surface p-5 sm:p-7">
        <h2 className="font-display text-lg font-semibold text-ink mb-4">
          Campus Details
        </h2>
        <ProfileForm
          intent="update"
          initialValues={{
            full_name: ctx.profile.full_name,
            department: ctx.profile.department,
            batch_year: ctx.profile.batch_year,
            whatsapp_number: contact?.whatsapp_number ?? '',
          }}
        />
      </section>

      <section className="rounded-2xl border border-border bg-surface p-5 sm:p-6 space-y-3">
        <h2 className="font-display text-lg font-semibold text-ink">
          Blocked Users ({blockedUsers.length})
        </h2>
        {blockedUsers.length === 0 ? (
          <p className="text-sm text-ink-muted">
            Aap ne kisi ko block nahi kiya hua.
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {blockedUsers.map((row) => (
              <li
                key={row.blocked_id}
                className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="min-w-0">
                  <div className="font-medium text-ink truncate">
                    {row.blocked?.full_name ?? 'NED Student'}
                  </div>
                  <div className="text-xs text-ink-muted">
                    {getDepartmentShort(row.blocked?.department ?? 'OTHER')} &apos;
                    {String(row.blocked?.batch_year ?? 2024).slice(-2)}
                  </div>
                </div>
                <UnblockButton targetUserId={row.blocked_id} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
