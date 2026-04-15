import { AlertTriangle, CheckCircle2, ShieldAlert } from 'lucide-react';
import { Badge } from './ui/badge';
import { Card, CardContent } from './ui/card';
import { cn, formatCurrency } from '../lib/utils';

export interface BudgetControlProps {
  ceiling: number;
  spent: number;
  currency: 'INR' | 'USD';
}

export interface BudgetControlResult {
  remaining: number;
  utilizationPct: number;
  status: 'healthy' | 'watch' | 'critical';
}

export function BudgetControl(props: BudgetControlProps): BudgetControlResult {
  const remaining = Math.max(0, props.ceiling - props.spent);
  const utilizationPct =
    props.ceiling <= 0 ? 0 : Math.max(0, Math.min(100, Number(((props.spent / props.ceiling) * 100).toFixed(2))));

  const status =
    utilizationPct >= 90 ? 'critical' : utilizationPct >= 75 ? 'watch' : 'healthy';

  return {
    remaining,
    utilizationPct,
    status
  };
}

function statusMeta(status: BudgetControlResult['status']): {
  icon: JSX.Element;
  badge: 'success' | 'warning' | 'danger';
  label: string;
} {
  if (status === 'critical') {
    return {
      icon: <ShieldAlert className="size-4" />,
      badge: 'danger',
      label: 'Critical'
    };
  }
  if (status === 'watch') {
    return {
      icon: <AlertTriangle className="size-4" />,
      badge: 'warning',
      label: 'Watch'
    };
  }

  return {
    icon: <CheckCircle2 className="size-4" />,
    badge: 'success',
    label: 'Healthy'
  };
}

export function BudgetControlCard(props: BudgetControlProps): JSX.Element {
  const result = BudgetControl(props);
  const meta = statusMeta(result.status);

  return (
    <Card>
      <CardContent className="space-y-4 pt-5">
        <div className="flex items-center justify-between">
          <div className="text-sm text-[hsl(var(--muted-foreground))]">Budget Guardrail</div>
          <Badge variant={meta.badge} className="gap-1">{meta.icon}{meta.label}</Badge>
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          <div>
            <div className="text-xs text-[hsl(var(--muted-foreground))]">Ceiling</div>
            <div className="font-semibold">{formatCurrency(props.ceiling, props.currency)}</div>
          </div>
          <div>
            <div className="text-xs text-[hsl(var(--muted-foreground))]">Spent</div>
            <div className="font-semibold">{formatCurrency(props.spent, props.currency)}</div>
          </div>
          <div>
            <div className="text-xs text-[hsl(var(--muted-foreground))]">Remaining</div>
            <div className="font-semibold">{formatCurrency(result.remaining, props.currency)}</div>
          </div>
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[hsl(var(--muted-foreground))]">Utilization</span>
            <span className="font-medium">{result.utilizationPct}%</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-[hsl(var(--secondary))/0.6]">
            <div
              className={cn(
                'h-full rounded-full transition-all',
                result.status === 'critical'
                  ? 'bg-rose-500'
                  : result.status === 'watch'
                    ? 'bg-amber-500'
                    : 'bg-emerald-500'
              )}
              style={{ width: `${result.utilizationPct}%` }}
            />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export function renderBudgetControl(props: BudgetControlProps): JSX.Element {
  return <BudgetControlCard {...props} />;
}