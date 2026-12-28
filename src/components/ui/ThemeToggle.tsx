'use client';

import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';

const STORAGE_KEY = 'saath-chalo-theme';

export function ThemeToggle({ showLabel = false }: { showLabel?: boolean }) {
  const [isDark, setIsDark] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setIsDark(document.documentElement.classList.contains('dark'));
  }, []);

  function toggleTheme() {
    const nextDark = !document.documentElement.classList.contains('dark');
    document.documentElement.classList.toggle('dark', nextDark);
    setIsDark(nextDark);
    try {
      localStorage.setItem(STORAGE_KEY, nextDark ? 'dark' : 'light');
    } catch {
      // Ignore storage errors (private browsing)
    }
  }

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Light mode on karo' : 'Dark mode on karo'}
      className={`inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-surface text-ink transition-colors hover:bg-surface-muted active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer ${
        showLabel ? 'min-h-[44px] px-4 text-sm font-medium' : 'min-h-[44px] min-w-[44px]'
      }`}
    >
      {mounted && isDark ? (
        <>
          <Sun className="h-[18px] w-[18px] text-marigold" aria-hidden="true" />
          {showLabel && <span>Light mode</span>}
        </>
      ) : (
        <>
          <Moon className="h-[18px] w-[18px] text-ink-muted" aria-hidden="true" />
          {showLabel && <span>Dark mode</span>}
        </>
      )}
    </button>
  );
}
