import { cn } from '../lib/utils';

export interface KPIDataPoint {
  label: string;
  value: number;
  target: number;
}

function pct(value: number, target: number): number {
  if (target <= 0) {
    return 0;
  }

  return Math.max(0, Math.min(100, Math.round((value / target) * 100)));
}

export function KPIChart({ data, className }: { data: KPIDataPoint[]; className?: string }): JSX.Element {
  if (data.length === 0) {
    return <p className="text-sm text-[hsl(var(--muted-foreground))]">No KPI data available.</p>;
  }

  return (
    <div className={cn('space-y-3', className)}>
      {data.map((item) => {
        const percent = pct(item.value, item.target);
        return (
          <div key={`${item.label}-${item.value}`} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="truncate pr-2 font-medium">{item.label}</span>
              <span className="text-[hsl(var(--muted-foreground))]">{item.value}/{item.target} ({percent}%)</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-[hsl(var(--secondary))/0.65]">
              <div className="h-full rounded-full bg-[hsl(var(--primary))]" style={{ width: `${percent}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}