'use client';

import { useEffect } from 'react';
import { Button } from '../components/ui/button';

export default function ErrorPage({
  error,
  reset
}: {
  error: Error & { digest?: string };
  reset: () => void;
}): JSX.Element {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="control-shell flex min-h-[50vh] flex-col items-center justify-center gap-3 py-10">
      <h2 className="text-xl font-semibold">Page failed to load</h2>
      <p className="text-sm text-[hsl(var(--muted-foreground))]">{error.message}</p>
      <Button variant="outline" onClick={reset}>Try again</Button>
    </main>
  );
}