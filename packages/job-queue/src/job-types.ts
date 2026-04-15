export type QueuePriority = 'critical' | 'high' | 'normal' | 'low';

export type ExternalActionJobType = 'composio.execute';

export interface TenantQueueScope {
  tenantId: string;
  workspaceId: string;
}

export interface ExternalActionJobPayload extends TenantQueueScope {
  jobType: ExternalActionJobType;
  traceId: string;
  actionType: string;
  toolSlug: string;
  toolkitSlug?: string;
  connectedAccountId?: string;
  arguments: Record<string, unknown>;
  version?: string;
  dangerouslySkipVersionCheck?: boolean;
  objectiveId?: string;
  engineId?: string;
  agentId?: string;
  goalId?: string;
  executionMode: 'real';
  source: 'external_action';
  priority: QueuePriority;
  requestedAt: string;
}

export interface ExternalActionJobResult {
  successful: boolean;
  data: Record<string, unknown>;
  error?: string;
  logId?: string;
  traceId: string;
  attemptsMade: number;
  queueName: string;
  queuedAt: string;
  completedAt: string;
  executionMode: 'real';
}

export interface DeadLetterJobPayload {
  original: ExternalActionJobPayload;
  failedAt: string;
  attemptsMade: number;
  error: string;
  stacktrace: string[];
}

export interface QueueEnqueueOptions {
  priority?: QueuePriority;
  repeatEveryMs?: number;
  timeoutMs?: number;
}

export interface QueueProcessorContext {
  queueName: string;
  jobId: string;
  attemptsMade: number;
}

export interface QueueMonitorSnapshot {
  tenantId: string;
  workspaceId: string;
  queueName: string;
  dlqName: string;
  completed: number;
  failed: number;
  stalled: number;
  active: number;
  waiting: number;
  delayed: number;
  paused: number;
  dlqWaiting: number;
  lastError?: string;
  lastCompletedAt?: string;
  lastFailedAt?: string;
}

function sanitizeQueueSegment(value: string): string {
  const normalized = value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  if (!normalized) {
    return 'unknown';
  }
  return normalized.slice(0, 64);
}

export function tenantQueueName(scope: TenantQueueScope): string {
  const tenant = sanitizeQueueSegment(scope.tenantId);
  const workspace = sanitizeQueueSegment(scope.workspaceId);
  return `tenant-${tenant}-workspace-${workspace}-external-actions`;
}

export function tenantDlqName(scope: TenantQueueScope): string {
  return `${tenantQueueName(scope)}-dlq`;
}
