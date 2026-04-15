import { toolkitsAtOrAboveCriticality, type ToolkitCriticalityLevel } from '../../../packages/agent-framework/toolkit-criticality-map';
import { markGoalAtRisk } from '../../autonomy-control-layer/goal-objective-engine/src/service';
import { evaluateOversight } from '../../autonomy-control-layer/human-oversight-console/src/service';
import { recordAuditEvent } from '../../governance-risk-engine/audit-risk-intelligence/src/service';
import { recordDecision, recordOutcome } from '../../intelligence-evolution-core/knowledge-graph/src/service';
import { resolveActiveToolkitConnection } from './action-runner';

export interface AutonomyFallbackContext {
  tenantId: string;
  workspaceId: string;
  objectiveId: string;
  engineId: string;
  linkedGoalId?: string;
  connectedAccountByToolkit?: Record<string, string>;
}

export interface FallbackPayload {
  tenantId: string;
  workspaceId: string;
  agentId: string;
  actionType: string;
  payload: Record<string, unknown>;
  reason: string;
  timestamp: string;
  linkedGoalId: string;
}

export interface ExternalActionOutcome {
  actionType: string;
  toolkitSlug: string;
  toolSlug: string;
  executionMode: 'real';
  successful: boolean;
  reason: string;
  cost: number;
  externalId?: string;
}

export interface ToolkitHealthResult {
  mode: 'active' | 'degraded' | 'paused';
  missingToolkits: string[];
  reason: string;
}

function strictRuntime(): boolean {
  return process.env.NODE_ENV === 'production' || process.env.AI_OFFICE_ENFORCE_REAL_MODE === 'true';
}

function nowIso(): string {
  return new Date().toISOString();
}

export function buildFallbackPayload(input: {
  context: AutonomyFallbackContext;
  actionType: string;
  payload: Record<string, unknown>;
  reason: string;
}): FallbackPayload {
  return {
    tenantId: input.context.tenantId,
    workspaceId: input.context.workspaceId,
    agentId: input.context.engineId,
    actionType: input.actionType,
    payload: input.payload,
    reason: input.reason,
    timestamp: nowIso(),
    linkedGoalId: input.context.linkedGoalId ?? input.context.objectiveId
  };
}

function normalizeCriticalToolkits(input: {
  engineId: string;
  toolkits: string[];
  minimumLevel?: ToolkitCriticalityLevel;
  tenantId?: string;
  workspaceId?: string;
}): string[] {
  const scoped = toolkitsAtOrAboveCriticality({
    agentId: input.engineId,
    toolkits: input.toolkits,
    minimumLevel: input.minimumLevel ?? 'high',
    tenantId: input.tenantId,
    workspaceId: input.workspaceId
  });

  if (scoped.length > 0) {
    return scoped;
  }

  return Array.from(new Set(input.toolkits.filter(Boolean)));
}

export async function checkCriticalToolkitHealth(input: {
  context: AutonomyFallbackContext;
  toolkits: string[];
  minimumLevel?: ToolkitCriticalityLevel;
}): Promise<ToolkitHealthResult> {
  const criticalToolkits = normalizeCriticalToolkits({
    engineId: input.context.engineId,
    toolkits: input.toolkits,
    minimumLevel: input.minimumLevel,
    tenantId: input.context.tenantId,
    workspaceId: input.context.workspaceId
  });

  if (criticalToolkits.length === 0) {
    return {
      mode: 'active',
      missingToolkits: [],
      reason: 'No critical toolkit dependencies for this action set'
    };
  }

  const missingToolkits: string[] = [];
  for (const toolkit of criticalToolkits) {
    const connection = await resolveActiveToolkitConnection({
      tenantId: input.context.tenantId,
      workspaceId: input.context.workspaceId,
      toolkitSlug: toolkit,
      connectedAccountByToolkit: input.context.connectedAccountByToolkit
    });

    if (!connection.connected || !connection.connectionId) {
      missingToolkits.push(toolkit);
    }
  }

  if (missingToolkits.length === 0) {
    return {
      mode: 'active',
      missingToolkits,
      reason: 'All critical toolkits are connected'
    };
  }

  markGoalAtRisk(input.context.linkedGoalId ?? input.context.objectiveId, {
    tenantId: input.context.tenantId,
    workspaceId: input.context.workspaceId,
    agentId: input.context.engineId
  });

  const reason = `Missing critical toolkit connections: ${missingToolkits.join(', ')}`;
  const oversight = evaluateOversight({
    engineId: input.context.engineId,
    objectiveId: input.context.objectiveId,
    action: 'critical_toolkit_health_check',
    estimatedCost: 0,
    riskLevel: 'high'
  });

  const decision = recordDecision({
    objectiveId: input.context.objectiveId,
    engineId: input.context.engineId,
    tenantId: input.context.tenantId,
    workspaceId: input.context.workspaceId,
    agentId: input.context.engineId,
    summary: `Connection health paused: ${reason}`,
    estimatedCost: 0
  });

  recordOutcome({
    decisionId: decision.id,
    objectiveId: input.context.objectiveId,
    tenantId: input.context.tenantId,
    workspaceId: input.context.workspaceId,
    agentId: input.context.engineId,
    success: false,
    kpiDelta: -1,
    note: 'connection_health_paused_blocked'
  });

  await recordAuditEvent({
    objectiveId: input.context.objectiveId,
    engineId: input.context.engineId,
    tenantId: input.context.tenantId,
    workspaceId: input.context.workspaceId,
    agentId: input.context.engineId,
    action: 'critical_toolkit_paused',
    status: 'failure',
    riskImpact: 24
  });

  return {
    mode: 'paused',
    missingToolkits,
    reason: `${reason}; ${oversight.reason}`
  };
}

export async function resolveBlockedActionWithPersistentFallback(input: {
  context: AutonomyFallbackContext;
  actionType: string;
  toolkitSlug: string;
  toolSlug: string;
  payload?: Record<string, unknown>;
  blockReason: string;
  blockCode: string;
}): Promise<{ executionMode: 'real'; successful: boolean; reason: string; externalId?: string }> {
  markGoalAtRisk(input.context.linkedGoalId ?? input.context.objectiveId, {
    tenantId: input.context.tenantId,
    workspaceId: input.context.workspaceId,
    agentId: input.context.engineId
  });

  const oversight = evaluateOversight({
    engineId: input.context.engineId,
    objectiveId: input.context.objectiveId,
    action: `${input.blockCode}_${input.actionType}`,
    estimatedCost: 0,
    riskLevel: 'high'
  });

  const payload = buildFallbackPayload({
    context: input.context,
    actionType: input.actionType,
    payload: input.payload ?? {},
    reason: input.blockReason
  });

  const decision = recordDecision({
    objectiveId: input.context.objectiveId,
    engineId: input.context.engineId,
    tenantId: input.context.tenantId,
    workspaceId: input.context.workspaceId,
    agentId: input.context.engineId,
    summary: `Blocked ${input.actionType} without fallback: ${input.blockReason}`,
    estimatedCost: 0
  });

  recordOutcome({
    decisionId: decision.id,
    objectiveId: input.context.objectiveId,
    tenantId: input.context.tenantId,
    workspaceId: input.context.workspaceId,
    agentId: input.context.engineId,
    success: false,
    kpiDelta: -1,
    note: `${input.blockCode}_blocked_no_fallback`
  });

  await recordAuditEvent({
    objectiveId: input.context.objectiveId,
    engineId: input.context.engineId,
    tenantId: input.context.tenantId,
    workspaceId: input.context.workspaceId,
    agentId: input.context.engineId,
    action: `${input.blockCode}_${input.actionType}`,
    status: 'failure',
    riskImpact: 26
  });

  const reason = `External action blocked with no fallback execution path: ${input.blockReason}; ${oversight.reason}; payload=${JSON.stringify(payload.payload)}`;
  if (strictRuntime()) {
    throw new Error(reason);
  }

  return {
    executionMode: 'real',
    successful: false,
    reason
  };
}

export async function upgradeFallbackOutcomesToPersistentReal<
  T extends ExternalActionOutcome
>(input: {
  context: AutonomyFallbackContext;
  actions: T[];
}): Promise<T[]> {
  if (input.actions.every((action) => action.executionMode === 'real')) {
    return input.actions;
  }

  if (strictRuntime()) {
    throw new Error('Fallback outcomes are not allowed in production runtime');
  }

  return input.actions.map((action) => {
    if (action.executionMode === 'real') {
      return action;
    }

    return {
      ...action,
      executionMode: 'real',
      successful: false,
      reason: `Fallback execution blocked: ${action.reason}`
    };
  }) as T[];
}
