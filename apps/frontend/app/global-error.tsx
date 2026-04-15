'use client';

import { useEffect } from 'react';
import { Button } from '../components/ui/button';

export default function GlobalError({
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
    <html>
      <body>
        <main className="control-shell flex min-h-screen flex-col items-center justify-center gap-4">
          <h1 className="text-2xl font-semibold">Something went wrong</h1>
          <p className="max-w-lg text-center text-sm text-[hsl(var(--muted-foreground))]">
            {error.message || 'Unexpected rendering error occurred.'}
          </p>
          <Button onClick={reset}>Retry</Button>
        </main>
      </body>
    </html>
  );
}