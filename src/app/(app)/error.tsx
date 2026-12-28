'use client';

import { ErrorState } from '@/components/ui/States';

export default function AppError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <ErrorState
      title="Page load nahi ho saka"
      description="Temporary error aa gaya hai. Dobara try karo."
      onRetry={reset}
    />
  );
}
