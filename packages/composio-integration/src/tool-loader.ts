import {
  executeExternalActionJob,
  registerExternalActionProcessor,
  type ExternalActionJobPayload,
  type ExternalActionJobResult,
  type QueuePriority
} from '../../job-queue/src';
import {
  initializeObservability,
  recordActionExecution,
  withTelemetrySpan
} from '../../observability-plane/src';
import {
  enforceQuotaWithBudgetGovernor
} from '../../../services/operations-finance-engine/saas-billing-core/src/service';
import { markGoalAtRisk } from '../../../services/autonomy-control-layer/goal-objective-engine/src/service';
import { evaluateOversight } from '../../../services/autonomy-control-layer/human-oversight-console/src/service';
import { recordAuditEvent } from '../../../services/governance-risk-engine/audit-risk-intelligence/src/service';
import { recordDecision, recordOutcome } from '../../../services/intelligence-evolution-core/knowledge-graph/src/service';
import { getComposioClient } from './composio-client';
import type {
  LoadedComposioTools,
  TenantToolRequest,
  ToolExecutionRequest,
  ToolExecutionResult
} from './types';

let queueProcessorRegistered = false;

export function composioUserIdForTenant(tenantId: string): string {
  return `tenant_${tenantId}`;
}

function asToolArray(input: unknown): unknown[] {
  if (Array.isArray(input)) {
    return input;
  }

  if (input && typeof input === 'object' && 'tools' in input) {
    const withTools = input as { tools?: unknown };
    if (Array.isArray(withTools.tools)) {
      return withTools.tools;
    }
  }

  return [];
}

function extractToolName(tool: unknown): string | undefined {
  if (!tool || typeof tool !== 'object') {
    return undefined;
  }

  const maybeObject = tool as {
    function?: { name?: string };
    name?: string;
    slug?: string;
  };

  return maybeObject.function?.name ?? maybeObject.name ?? maybeObject.slug;
}

export async function loadToolsForTenant(
  request: TenantToolRequest
): Promise<LoadedComposioTools> {
  const composio = getComposioClient();
  const userId = composioUserIdForTenant(request.tenantId);
  const rawTools = await composio.tools.get(userId, {
    toolkits: request.toolkits
  });
  const tools = asToolArray(rawTools);

  const filteredTools =
    request.allowedTools && request.allowedTools.length > 0
      ? tools.filter((tool) => {
          const toolName = extractToolName(tool);
          return toolName ? request.allowedTools?.includes(toolName) : false;
        })
      : tools;

  return {
    tenantId: request.tenantId,
    workspaceId: request.workspaceId,
    userId,
    toolkits: request.toolkits,
    tools: filteredTools,
    loadedAt: new Date().toISOString()
  };
}

function nowIso(): string {
  return new Date().toISOString();
}

function randomTraceId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
}

function readStringRecord(
  input: Record<string, unknown>,
  key: string
): string | undefined {
  const value = input[key];
  if (typeof value === 'string' && value.length > 0) {
    return value;
  }

  return undefined;
}

function resolvePriority(request: ToolExecutionRequest): QueuePriority {
  if (request.priority) {
    return request.priority;
  }

  return 'high';
}

function resolveExecutionMode(request: ToolExecutionRequest): 'real' {
  if (request.executionMode && request.executionMode !== 'real') {
    throw new Error('Fallback execution mode is disabled');
  }

  if (request.source && request.source !== 'external_action') {
    throw new Error('Persistent fallback execution source is disabled');
  }

  return 'real';
}

function resolveActionType(request: ToolExecutionRequest): string {
  return request.actionType ?? request.toolSlug;
}

function resolveObjectiveId(request: ToolExecutionRequest): string {
  return (
    request.objectiveId ??
    readStringRecord(request.arguments, 'objectiveId') ??
    `${request.tenantId}:${request.workspaceId}:autonomy:${Date.now()}`
  );
}

function resolveEngineId(request: ToolExecutionRequest): string {
  return (
    request.engineId ??
    request.agentId ??
    readStringRecord(request.arguments, 'engineId') ??
    readStringRecord(request.arguments, 'agentId') ??
    'autonomy-runtime'
  );
}

function resolveGoalId(request: ToolExecutionRequest): string | undefined {
  return (
    request.goalId ??
    readStringRecord(request.arguments, 'goalId') ??
    readStringRecord(request.arguments, 'linkedGoalId')
  );
}

function createQueuePayload(
  request: ToolExecutionRequest
): ExternalActionJobPayload {
  return {
    tenantId: request.tenantId,
    workspaceId: request.workspaceId,
    jobType: 'composio.execute',
    traceId: request.traceId ?? randomTraceId('tool-exec'),
    actionType: resolveActionType(request),
    toolSlug: request.toolSlug,
    toolkitSlug: request.toolkitSlug,
    connectedAccountId: request.connectedAccountId,
    arguments: request.arguments,
    version: request.version,
    dangerouslySkipVersionCheck: request.dangerouslySkipVersionCheck,
    objectiveId: resolveObjectiveId(request),
    engineId: resolveEngineId(request),
    agentId: request.agentId,
    goalId: resolveGoalId(request),
    executionMode: resolveExecutionMode(request),
    source: 'external_action',
    priority: resolvePriority(request),
    requestedAt: nowIso()
  };
}

function observabilityScopeFromPayload(payload: ExternalActionJobPayload): {
  tenantId: string;
  workspaceId: string;
  agentId?: string;
  goalId?: string;
  objectiveId?: string;
  actionType: string;
  toolkitSlug?: string;
  executionMode: 'real';
} {
  return {
    tenantId: payload.tenantId,
    workspaceId: payload.workspaceId,
    agentId: payload.agentId ?? payload.engineId,
    goalId: payload.goalId,
    objectiveId: payload.objectiveId,
    actionType: payload.actionType,
    toolkitSlug: payload.toolkitSlug,
    executionMode: payload.executionMode
  };
}

async function executeToolDirect(
  payload: ExternalActionJobPayload
): Promise<ToolExecutionResult> {
  return withTelemetrySpan(
    'composio.execute.provider_call',
    observabilityScopeFromPayload(payload),
    async () => {
      const composio = getComposioClient();
      const response = await composio.tools.execute(payload.toolSlug, {
        userId: composioUserIdForTenant(payload.tenantId),
        arguments: payload.arguments,
        connectedAccountId: payload.connectedAccountId,
        version: payload.version,
        dangerouslySkipVersionCheck: payload.dangerouslySkipVersionCheck ?? true
      });

      return {
        successful: response.successful,
        data: response.data,
        error: response.error ?? undefined,
        logId: response.logId
      };
    }
  );
}

function ensureQueueProcessorRegistered(): void {
  if (queueProcessorRegistered) {
    return;
  }

  registerExternalActionProcessor(
    'composio.execute',
    async (payload, context): Promise<ExternalActionJobResult> => {
      const execution = await executeToolDirect(payload);
      if (!execution.successful) {
        throw new Error(
          execution.error ??
            `Composio execution failed for ${payload.toolSlug} (${payload.actionType})`
        );
      }

      return {
        successful: true,
        data: execution.data,
        error: execution.error,
        logId: execution.logId,
        traceId: payload.traceId,
        attemptsMade: context.attemptsMade,
        queueName: context.queueName,
        queuedAt: payload.requestedAt,
        completedAt: nowIso(),
        executionMode: payload.executionMode
      };
    }
  );

  queueProcessorRegistered = true;
}

async function escalateQueuedFailure(input: {
  request: ToolExecutionRequest;
  payload: ExternalActionJobPayload;
  reason: string;
}): Promise<void> {
  const objectiveId = input.payload.objectiveId ?? resolveObjectiveId(input.request);
  const engineId = input.payload.engineId ?? resolveEngineId(input.request);
  const agentId = input.request.agentId ?? engineId;

  const goalId = input.payload.goalId;
  if (goalId) {
    markGoalAtRisk(goalId, {
      tenantId: input.request.tenantId,
      workspaceId: input.request.workspaceId,
      agentId
    });
  }

  const oversight = evaluateOversight({
    engineId,
    objectiveId,
    action: `queued_${input.payload.actionType}`,
    estimatedCost: 0,
    riskLevel: 'high'
  });

  const decision = recordDecision({
    objectiveId,
    engineId,
    tenantId: input.request.tenantId,
    workspaceId: input.request.workspaceId,
    agentId,
    summary: `Queued external action failed: ${input.reason}; trace=${input.payload.traceId}; oversight=${oversight.reason}`,
    estimatedCost: 0
  });

  recordOutcome({
    decisionId: decision.id,
    objectiveId,
    tenantId: input.request.tenantId,
    workspaceId: input.request.workspaceId,
    agentId,
    success: false,
    kpiDelta: -2,
    note: 'queued_external_action_failure'
  });

  await recordAuditEvent({
    objectiveId,
    engineId,
    tenantId: input.request.tenantId,
    workspaceId: input.request.workspaceId,
    agentId,
    action: `queue_failure_${input.payload.actionType}`,
    status: 'failure',
    riskImpact: 28
  });
}

export async function executeToolForTenant(
  request: ToolExecutionRequest
): Promise<ToolExecutionResult> {
  await initializeObservability({
    serviceName: 'composio-integration'
  });
  ensureQueueProcessorRegistered();
  const payload = createQueuePayload(request);
  const startedAtMs = Date.now();
  const agentId = payload.agentId ?? payload.engineId ?? 'autonomy-runtime';
  const engineId = payload.engineId ?? payload.agentId ?? 'autonomy-runtime';

  return withTelemetrySpan(
    'composio.execute.request',
    observabilityScopeFromPayload(payload),
    async () => {
      const billingGate = enforceQuotaWithBudgetGovernor({
        tenantId: payload.tenantId,
        workspaceId: payload.workspaceId,
        agentId,
        engineId,
        metric: 'actions_executed',
        quantity: 1,
        source: `composio:${payload.toolSlug}`,
        note: `External action ${payload.actionType}`,
        objectiveId: payload.objectiveId,
        estimatedCost: 0,
        executionMode: payload.executionMode,
        commitBudgetOnAccept: false,
        meterToStripe: true
      });

      if (!billingGate.allowed) {
        await escalateQueuedFailure({
          request,
          payload,
          reason: `Billing gate blocked action: ${billingGate.reason}`
        });

        return {
          successful: false,
          data: {},
          error: `Billing gate blocked action: ${billingGate.reason}`
        };
      }

      try {
        const result = await executeExternalActionJob({
          payload,
          options: {
            priority: payload.priority
          }
        });

        recordActionExecution({
          ...observabilityScopeFromPayload(payload),
          success: result.successful,
          durationMs: Date.now() - startedAtMs,
          error: result.error
        });

        if (!result.successful) {
          await escalateQueuedFailure({
            request,
            payload,
            reason: result.error ?? 'Unknown queued execution failure'
          });
        }

        return {
          successful: result.successful,
          data: result.data,
          error: result.error,
          logId: result.logId
        };
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);

        recordActionExecution({
          ...observabilityScopeFromPayload(payload),
          success: false,
          durationMs: Date.now() - startedAtMs,
          error: message
        });

        await escalateQueuedFailure({
          request,
          payload,
          reason: message
        });

        return {
          successful: false,
          data: {},
          error: message
        };
      }
    }
  );
}
