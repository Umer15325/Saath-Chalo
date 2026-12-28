import { TicketFeedSkeleton } from '@/components/ui/States';

export default function AppLoading() {
  return (
    <div className="space-y-6">
      <div className="h-8 w-56 rounded-xl bg-surface-muted animate-pulse" />
      <TicketFeedSkeleton count={4} />
    </div>
  );
}
