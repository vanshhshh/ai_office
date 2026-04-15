import type { WorkflowStep } from '../lib/models';
import { Badge } from './ui/badge';
import { cn } from '../lib/utils';

const statusOrder: Record<WorkflowStep['status'], number> = {
  running: 0,
  blocked: 1,
  todo: 2,
  done: 3
};

function normalizeStep(step: string | WorkflowStep): WorkflowStep {
  if (typeof step === 'string') {
    return {
      name: step,
      owner: 'unassigned',
      status: 'todo'
    };
  }

  return step;
}

export function WorkflowBuilder(steps: Array<string | WorkflowStep>): WorkflowStep[] {
  return steps
    .map(normalizeStep)
    .sort((left, right) => statusOrder[left.status] - statusOrder[right.status]);
}

function badgeVariant(status: WorkflowStep['status']): 'success' | 'warning' | 'danger' | 'secondary' {
  if (status === 'running') {
    return 'success';
  }
  if (status === 'blocked') {
    return 'danger';
  }
  if (status === 'todo') {
    return 'warning';
  }

  return 'secondary';
}

export function WorkflowList({
  steps,
  className
}: {
  steps: Array<string | WorkflowStep>;
  className?: string;
}): JSX.Element {
  const normalized = WorkflowBuilder(steps);
  if (normalized.length === 0) {
    return <p className="text-sm text-[hsl(var(--muted-foreground))]">No workflow steps provided.</p>;
  }

  return (
    <ol className={cn('space-y-2', className)}>
      {normalized.map((step) => (
        <li key={`${step.name}-${step.owner}`} className="flex items-center justify-between rounded-lg border border-[hsl(var(--border))] p-3">
          <div>
            <div className="text-sm font-medium">{step.name}</div>
            <div className="text-xs text-[hsl(var(--muted-foreground))]">owner={step.owner}</div>
          </div>
          <Badge variant={badgeVariant(step.status)}>{step.status}</Badge>
        </li>
      ))}
    </ol>
  );
}

export function renderWorkflow(steps: Array<string | WorkflowStep>): JSX.Element {
  return <WorkflowList steps={steps} />;
}