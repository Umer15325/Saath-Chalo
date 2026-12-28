'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useState, useTransition } from 'react';
import { Search, X } from 'lucide-react';
import { EVENT_CATEGORIES } from '@/lib/constants';

export function EventFeedFilters({
  initialQuery,
  initialCategory,
}: {
  initialQuery: string;
  initialCategory: string;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(initialQuery);
  const [isPending, startTransition] = useTransition();

  function updateParams(nextQ: string, nextCategory: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (nextQ.trim()) params.set('q', nextQ.trim());
    else params.delete('q');

    if (nextCategory && nextCategory !== 'all') params.set('category', nextCategory);
    else params.delete('category');

    const qs = params.toString();
    startTransition(() => {
      router.replace(qs ? `/?${qs}` : '/', { scroll: false });
    });
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    updateParams(query, initialCategory);
  }

  return (
    <div className="space-y-3">
      <form
        onSubmit={handleSearchSubmit}
        role="search"
        className="flex items-center gap-2"
      >
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Event ya venue search karo (e.g. Qawali, Main Audi)..."
            aria-label="Search upcoming events"
            className="min-h-[44px] w-full rounded-xl border border-border bg-surface pl-10 pr-10 text-sm text-ink placeholder:text-ink-muted/80 focus:border-emerald focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                updateParams('', initialCategory);
              }}
              aria-label="Search clear karo"
              className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-muted hover:text-ink cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
        <button
          type="submit"
          disabled={isPending}
          className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-emerald px-4 text-sm font-semibold text-white transition-colors hover:bg-emerald-hover disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
        >
          Search
        </button>
      </form>

      {/* Interactive Category Filter Buttons */}
      <div
        role="tablist"
        aria-label="Filter events by category"
        className="flex items-center gap-1.5 overflow-x-auto pb-1 -mx-4 px-4 sm:mx-0 sm:px-0"
      >
        <button
          type="button"
          role="tab"
          aria-selected={initialCategory === 'all'}
          onClick={() => updateParams(query, 'all')}
          className={`min-h-[40px] rounded-xl px-3.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            initialCategory === 'all'
              ? 'bg-emerald text-white'
              : 'border border-border bg-surface text-ink-muted hover:text-ink'
          }`}
        >
          All
        </button>
        {EVENT_CATEGORIES.map((cat) => {
          const active = initialCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => updateParams(query, cat.id)}
              className={`min-h-[40px] rounded-xl px-3.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? cat.accent === 'marigold'
                    ? 'bg-marigold text-white'
                    : 'bg-emerald text-white'
                  : 'border border-border bg-surface text-ink-muted hover:text-ink'
              }`}
            >
              {cat.shortLabel}
            </button>
          );
        })}
      </div>
    </div>
  );
}
