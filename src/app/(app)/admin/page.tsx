import { ShieldCheck } from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { requireAdmin } from '@/lib/auth';
import {
  AdminReportsTable,
  type AdminReportItem,
} from '@/components/moderation/ModerationControls';
import { EmptyState, InlineAlert } from '@/components/ui/States';

export const dynamic = 'force-dynamic';

interface RawReportRow {
  id: string;
  target_type: 'event' | 'user';
  target_event_id: string | null;
  target_user_id: string | null;
  reason: string;
  details: string | null;
  status: 'open' | 'resolved' | 'dismissed';
  created_at: string;
  reporter: { full_name: string } | null;
  target_event: { title: string; status: string } | null;
  target_user: { full_name: string; is_suspended: boolean } | null;
}

export default async function AdminPage() {
  await requireAdmin();
  const supabase = await createClient();

  const { data, error } = await supabase
    .from('reports')
    .select(
      `
      id,
      target_type,
      target_event_id,
      target_user_id,
      reason,
      details,
      status,
      created_at,
      reporter:profiles!reports_reporter_id_fkey ( full_name ),
      target_event:events!reports_target_event_id_fkey ( title, status ),
      target_user:profiles!reports_target_user_id_fkey ( full_name, is_suspended )
    `
    )
    .order('status', { ascending: false }) // 'open' shows first alphabetically vs 'dismissed'/'resolved'
    .order('created_at', { ascending: false })
    .limit(100)
    .returns<RawReportRow[]>();

  const rows = (data ?? []).sort((a, b) => {
    if (a.status === 'open' && b.status !== 'open') return -1;
    if (a.status !== 'open' && b.status === 'open') return 1;
    return b.created_at.localeCompare(a.created_at);
  });

  const reports: AdminReportItem[] = rows.map((r) => ({
    id: r.id,
    target_type: r.target_type,
    target_event_id: r.target_event_id,
    target_event_title: r.target_event?.title ?? null,
    target_event_status: r.target_event?.status ?? null,
    target_user_id: r.target_user_id,
    target_user_name: r.target_user?.full_name ?? null,
    target_user_suspended: r.target_user?.is_suspended ?? false,
    reporter_name: r.reporter?.full_name ?? 'Student',
    reason: r.reason,
    details: r.details,
    status: r.status,
    created_at: r.created_at,
  }));

  const openCount = reports.filter((r) => r.status === 'open').length;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">
            Admin Moderation Console
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Reports review karo, fake/spam events remove karo, ya accounts suspend karo.
          </p>
        </div>
        <p className="font-mono text-xs text-ink-muted tabular-nums">
          {openCount} open reports
        </p>
      </div>

      {error && (
        <InlineAlert
          variant="info"
          message="Reports fetch karne ke liye Postgres mein aapke profile ka role = 'admin' set hona zaroori hai (dekho README.md)."
        />
      )}

      {reports.length === 0 ? (
        <EmptyState
          icon={<ShieldCheck className="h-6 w-6" aria-hidden="true" />}
          title="Koi report pending nahi"
          description="Sab kuch clean hai! Jab koi student report submit karega, woh yahan show hogi."
        />
      ) : (
        <AdminReportsTable reports={reports} />
      )}
    </div>
  );
}
