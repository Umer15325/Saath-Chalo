'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Bell, CalendarPlus, Compass, Inbox, ListChecks, User } from 'lucide-react';
import { ThemeToggle } from '@/components/ui/ThemeToggle';

interface NavProps {
  unreadCount: number;
  isAdmin: boolean;
}

export function AppHeader({ unreadCount, isAdmin }: NavProps) {
  const pathname = usePathname();

  const links = [
    { href: '/', label: 'Feed' },
    { href: '/my-events', label: 'My Events' },
    { href: '/my-requests', label: 'Requests' },
    { href: '/notifications', label: unreadCount > 0 ? `Alerts (${unreadCount})` : 'Alerts' },
    { href: '/profile', label: 'Profile' },
  ];

  if (isAdmin) {
    links.push({ href: '/admin', label: 'Admin' });
  }

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-surface/90 backdrop-blur-md">
      {/* Desktop: clean 3-zone contract */}
      <div className="mx-auto hidden h-16 max-w-6xl items-center justify-between gap-8 px-6 md:flex">
        <Link
          href="/"
          className="font-display text-xl font-bold tracking-tight text-emerald whitespace-nowrap shrink-0"
        >
          Saath Chalo
        </Link>

        <nav
          aria-label="Primary"
          className="flex items-center gap-6 text-sm font-medium"
        >
          {links.map((item) => {
            const active =
              item.href === '/'
                ? pathname === '/'
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'text-emerald font-semibold'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[21px] h-0.5 bg-emerald"
                  />
                )}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/events/new"
            className="inline-flex min-h-[40px] items-center justify-center rounded-xl bg-emerald px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-hover whitespace-nowrap shrink-0"
          >
            Post Event
          </Link>
        </div>
      </div>

      {/* Mobile: compact 56px top bar */}
      <div className="flex h-14 items-center justify-between gap-3 px-4 md:hidden">
        <Link
          href="/"
          className="font-display text-lg font-bold tracking-tight text-emerald whitespace-nowrap shrink-0"
        >
          Saath Chalo
        </Link>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/notifications"
            aria-label={
              unreadCount > 0
                ? `${unreadCount} unread notifications`
                : 'Notifications'
            }
            className="relative inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-border bg-surface text-ink"
          >
            <Bell className="h-[18px] w-[18px]" aria-hidden="true" />
            {unreadCount > 0 && (
              <span className="absolute right-1.5 top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-marigold px-1 font-mono text-[10px] font-semibold text-white tabular-nums">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </Link>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}

export function MobileBottomNav() {
  const pathname = usePathname();

  const items = [
    { href: '/', label: 'Feed', icon: Compass },
    { href: '/my-events', label: 'My Events', icon: ListChecks },
    { href: '/events/new', label: 'Post', icon: CalendarPlus },
    { href: '/my-requests', label: 'Requests', icon: Inbox },
    { href: '/profile', label: 'Profile', icon: User },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-border bg-surface/95 backdrop-blur-md pb-safe md:hidden"
    >
      <div className="grid grid-cols-5 items-center">
        {items.map((item) => {
          const active =
            item.href === '/'
              ? pathname === '/'
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          const isPost = item.href === '/events/new';
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex min-h-[56px] flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'text-emerald font-semibold'
                  : isPost
                    ? 'text-marigold-ink'
                    : 'text-ink-muted'
              }`}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
