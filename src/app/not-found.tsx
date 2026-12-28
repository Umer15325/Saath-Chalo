import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
      <p className="font-mono text-sm font-semibold text-marigold-ink tabular-nums">
        404
      </p>
      <h1 className="mt-2 font-display text-2xl font-bold text-ink sm:text-3xl">
        Yeh page nahi mila
      </h1>
      <p className="mt-2 max-w-sm text-sm text-ink-muted">
        Shayad event delete ho gaya ho, block ki wajah se hidden ho, ya link ghalat ho.
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-emerald px-5 text-sm font-semibold text-white hover:bg-emerald-hover transition-colors"
      >
        Feed pe Wapas Jao
      </Link>
    </div>
  );
}
