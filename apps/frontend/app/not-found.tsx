import Link from 'next/link';
import { Button } from '../components/ui/button';

export default function NotFoundPage(): JSX.Element {
  return (
    <main className="control-shell flex min-h-[70vh] flex-col items-center justify-center gap-4 py-12 text-center">
      <h1 className="text-4xl font-bold">404</h1>
      <p className="text-sm text-[hsl(var(--muted-foreground))]">The requested page does not exist.</p>
      <Button asChild>
        <Link href="/control-plane/dashboard">Back to Control Plane</Link>
      </Button>
    </main>
  );
}