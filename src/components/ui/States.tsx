import Link from 'next/link';
import type { ReactNode } from 'react';

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  actionHref,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-surface px-6 py-12 text-center">
      <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-surface-muted text-emerald">
        {icon}
      </div>
      <h2 className="font-display text-lg font-semibold text-ink">{title}</h2>
      <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-ink-muted">
        {description}
      </p>
      {actionLabel && actionHref && (
        <Link
          href={actionHref}
          className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-emerald px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-hover whitespace-nowrap shrink-0"
        >
          {actionLabel}
        </Link>
      )}
    </div>
  );
}

export function ErrorState({
  title = 'Data load nahi ho saka',
  description = 'Internet connection check kar ke page dubara refresh karo.',
  onRetry,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-2xl border border-danger/30 bg-danger-soft px-6 py-10 text-center"
    >
      <h2 className="font-display text-lg font-semibold text-danger">{title}</h2>
      <p className="mt-1.5 max-w-md text-sm text-ink-muted">{description}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-danger px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 cursor-pointer"
        >
          Dobara Try Karo
        </button>
      )}
    </div>
  );
}

export function InlineAlert({
  variant,
  message,
}: {
  variant: 'error' | 'success' | 'info';
  message: string;
}) {
  const styles =
    variant === 'error'
      ? 'border-danger/30 bg-danger-soft text-danger'
      : variant === 'success'
        ? 'border-emerald/30 bg-emerald-soft text-emerald-ink'
        : 'border-marigold/30 bg-marigold-soft text-marigold-ink';

  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={`rounded-xl border px-4 py-3 text-sm font-medium leading-relaxed ${styles}`}
    >
      {message}
    </div>
  );
}

export function TicketSkeleton() {
  return (
    <div className="flex flex-col overflow-hidden rounded-2xl border border-border bg-surface sm:flex-row animate-pulse">
      <div className="flex items-center justify-between gap-2 bg-surface-muted px-4 py-3 sm:w-28 sm:flex-col sm:justify-center ticket-perf-h sm:border-b-0 sm:border-r sm:border-dashed sm:border-border">
        <div className="h-6 w-12 rounded bg-border/70" />
        <div className="h-4 w-16 rounded bg-border/50" />
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4 sm:p-5">
        <div className="h-3.5 w-32 rounded bg-surface-muted" />
        <div className="h-5 w-3/4 rounded bg-surface-muted" />
        <div className="h-4 w-1/2 rounded bg-surface-muted" />
        <div className="mt-2 flex items-center justify-between border-t border-border pt-3">
          <div className="h-4 w-24 rounded bg-surface-muted" />
          <div className="h-9 w-24 rounded-xl bg-surface-muted" />
        </div>
      </div>
    </div>
  );
}

export function TicketFeedSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {Array.from({ length: count }).map((_, i) => (
        <TicketSkeleton key={i} />
      ))}
    </div>
  );
}
