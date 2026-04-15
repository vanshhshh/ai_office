import Link from 'next/link';
import { Compass, Gauge, Settings2 } from 'lucide-react';
import { ModeToggle } from '../mode-toggle';
import { Button } from '../ui/button';

export function GlobalHeader({
  tenantId,
  workspaceId
}: {
  tenantId: string;
  workspaceId: string;
}): JSX.Element {
  return (
    <header className="sticky top-0 z-40 border-b border-[hsl(var(--border))/0.75] bg-[hsl(var(--background))/0.8] backdrop-blur">
      <div className="control-shell flex min-h-[var(--cp-header-height)] items-center justify-between gap-3 pb-3 pt-3">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-lg bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))]">
            <Compass className="size-5" />
          </div>
          <div>
            <div className="text-sm font-semibold tracking-wide">AI Office OS</div>
            <div className="text-xs text-[hsl(var(--muted-foreground))]">{tenantId} / {workspaceId}</div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" asChild>
            <Link href="/control-plane/dashboard">
              <Gauge className="mr-2 size-4" /> Dashboard
            </Link>
          </Button>
          <Button variant="outline" size="sm" asChild>
            <Link href="/settings">
              <Settings2 className="mr-2 size-4" /> Settings
            </Link>
          </Button>
          <ModeToggle />
        </div>
      </div>
    </header>
  );
}