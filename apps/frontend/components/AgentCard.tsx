import { Activity, AlertOctagon, Ban, CirclePause, Gauge, Wallet } from 'lucide-react';
import { Badge } from './ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { cn, formatCurrency } from '../lib/utils';
import type { AgentState } from '../lib/models';

export interface AgentCardProps {
  id: string;
  name: string;
  tenantId?: string;
  workspaceId?: string;
  group: string;
  state: AgentState;
  autonomyLevel: 1 | 2 | 3 | 4;
  kpiValue: number;
  kpiTarget: number;
  budgetCeiling: number;
  budgetSpent: number;
  lastUpdated: string;
}

function stateBadge(state: AgentState): { label: string; variant: 'success' | 'warning' | 'danger' | 'secondary'; icon: JSX.Element } {
  if (state === 'running') {
    return {
      label: 'RUNNING',
      variant: 'success',
      icon: <Activity className="size-3" />
    };
  }
  if (state === 'degraded') {
    return {
      label: 'DEGRADED',
      variant: 'warning',
      icon: <AlertOctagon className="size-3" />
    };
  }
  if (state === 'blocked') {
    return {
      label: 'BLOCKED',
      variant: 'danger',
      icon: <Ban className="size-3" />
    };
  }

  return {
    label: 'IDLE',
    variant: 'secondary',
    icon: <CirclePause className="size-3" />
  };
}

function progress(value: number, target: number): number {
  if (target <= 0) {
    return 0;
  }

  return Math.max(0, Math.min(100, Math.round((value / target) * 100)));
}

export function AgentCard(props: AgentCardProps): JSX.Element {
  const kpiPct = progress(props.kpiValue, props.kpiTarget);
  const budgetPct = progress(props.budgetSpent, props.budgetCeiling);
  const scopeLabel =
    props.tenantId && props.workspaceId
      ? `${props.tenantId}/${props.workspaceId}`
      : 'global/default';
  const badge = stateBadge(props.state);

  return (
    <Card className="@container h-full overflow-hidden">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <CardTitle className="text-base">{props.name}</CardTitle>
            <CardDescription className="font-mono text-xs">{props.id}</CardDescription>
          </div>
          <Badge variant={badge.variant} className="gap-1">
            {badge.icon}
            {badge.label}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <div className="grid gap-2 @md:grid-cols-2">
          <div className="rounded-lg border border-[hsl(var(--border))] p-2">
            <div className="text-xs text-[hsl(var(--muted-foreground))]">Group</div>
            <div className="font-medium capitalize">{props.group}</div>
          </div>
          <div className="rounded-lg border border-[hsl(var(--border))] p-2">
            <div className="text-xs text-[hsl(var(--muted-foreground))]">Autonomy</div>
            <div className="font-medium">L{props.autonomyLevel}</div>
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1 text-[hsl(var(--muted-foreground))]">
              <Gauge className="size-3" /> KPI
            </span>
            <span className="font-medium">{props.kpiValue}/{props.kpiTarget} ({kpiPct}%)</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-[hsl(var(--secondary))/0.65]">
            <div className={cn('h-full rounded-full bg-[hsl(var(--primary))]')} style={{ width: `${kpiPct}%` }} />
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="inline-flex items-center gap-1 text-[hsl(var(--muted-foreground))]">
              <Wallet className="size-3" /> Budget
            </span>
            <span className="font-medium">
              {formatCurrency(props.budgetSpent, 'INR')} / {formatCurrency(props.budgetCeiling, 'INR')} ({budgetPct}%)
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-[hsl(var(--secondary))/0.65]">
            <div className={cn('h-full rounded-full bg-[hsl(var(--accent))]')} style={{ width: `${budgetPct}%` }} />
          </div>
        </div>

        <div className="text-xs text-[hsl(var(--muted-foreground))]">Scope: {scopeLabel}</div>
        <div className="text-xs text-[hsl(var(--muted-foreground))]">Updated {new Date(props.lastUpdated).toLocaleString()}</div>
      </CardContent>
    </Card>
  );
}