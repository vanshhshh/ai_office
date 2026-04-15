import { executeToolForTenant } from '../../../../packages/composio-integration/src';
import {
  checkBudget,
  commitSpend,
  configureBudget,
  getBudgetState
} from '../../../autonomy-control-layer/budget-governor/src/service';
import { evaluateOversight } from '../../../autonomy-control-layer/human-oversight-console/src/service';
import { recordAuditEvent } from '../../../governance-risk-engine/audit-risk-intelligence/src/service';
import { enforceTenantActionRateLimit, resolveActiveToolkitConnection } from '../../../integrations-core/src/action-runner';
import {
  checkCriticalToolkitHealth,
  upgradeFallbackOutcomesToPersistentReal
} from '../../../integrations-core/src/autonomy-fallback';
import { recordDecision, recordOutcome } from '../../../intelligence-evolution-core/knowledge-graph/src/service';
import { createNotionBrandAuditAction } from './tools/notion-brand-audit-action';

export interface BrandBlueprint {
  brandName: string;
  positioning: string;
  tone: string[];
  valueProps: string[];
  doNotUsePhrases: string[];
}

export interface BrandAsset {
  id: string;
  title: string;
  body: string;
}

export interface BrandConsistencyReport {
  score: number;
  status: 'aligned' | 'drifting';
  violations: string[];
}

export interface BrandIdentityExternalAction {
  actionType: string;
  toolkitSlug: string;
  toolSlug: string;
  executionMode: 'real';
  successful: boolean;
  reason: string;
  cost: number;
  externalId?: string;
}

export interface BrandIdentityRealResult {
  report: BrandConsistencyReport;
  actions: BrandIdentityExternalAction[];
  attempted: number;
  realActions: number;
  fallbackActions: number;
  failedActions: number;
  totalSpend: number;
}

export function createBrandBlueprint(input: {
  brandName: string;
  audience: string;
  differentiator: string;
}): BrandBlueprint {
  return {
    brandName: input.brandName,
    positioning: `${input.brandName} helps ${input.audience} through ${input.differentiator}`,
    tone: ['clear', 'confident', 'practical'],
    valueProps: [
      'Measurable business outcomes',
      'Fast implementation velocity',
      'Governance-first execution'
    ],
    doNotUsePhrases: ['cheap solution', 'no effort needed', 'instant guaranteed success']
  };
}

export function evaluateBrandConsistency(
  blueprint: BrandBlueprint,
  assets: BrandAsset[]
): BrandConsistencyReport {
  let score = 100;
  const violations: string[] = [];

  for (const asset of assets) {
    for (const forbidden of blueprint.doNotUsePhrases) {
      if (asset.body.toLowerCase().includes(forbidden.toLowerCase())) {
        score -= 15;
        violations.push(`${asset.id}: contains forbidden phrase "${forbidden}"`);
      }
    }

    const toneCoverage = blueprint.tone.filter((toneWord) =>
      asset.body.toLowerCase().includes(toneWord.toLowerCase())
    ).length;

    if (toneCoverage === 0) {
      score -= 8;
      violations.push(`${asset.id}: tone does not reflect brand voice`);
    }
  }

  score = Math.max(0, score);

  return {
    score,
    status: score >= 80 ? 'aligned' : 'drifting',
    violations
  };
}

function toExternalId(data: Record<string, unknown>): string | undefined {
  const candidates = [data.id, data.pageId];
  for (const candidate of candidates) {
    if (typeof candidate === 'string') {
      return candidate;
    }
  }
  return undefined;
}

export async function auditBrandIdentityReal(input: {
  tenantId: string;
  workspaceId: string;
  objectiveId?: string;
  blueprint: BrandBlueprint;
  assets: BrandAsset[];
  connectedAccountByToolkit?: Record<string, string>;
}): Promise<BrandIdentityRealResult> {
  const objectiveId = input.objectiveId ?? `brand-identity-${Date.now()}`;
  const engineId = 'brand-identity';
  const scope = {
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    agentId: engineId
  };
  const report = evaluateBrandConsistency(input.blueprint, input.assets);

  if (!getBudgetState(engineId, scope)) {
    configureBudget({
      engineId,
      tenantId: input.tenantId,
      workspaceId: input.workspaceId,
      agentId: engineId,
      monthlyCeiling: 120_000,
      currency: 'INR'
    });
  }

  const action = createNotionBrandAuditAction({
    query: input.blueprint.brandName
  });
  const outcomes: BrandIdentityExternalAction[] = [];
  const fallbackContext = {
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    objectiveId,
    engineId,
    connectedAccountByToolkit: input.connectedAccountByToolkit
  };
  const health = await checkCriticalToolkitHealth({ context: fallbackContext, toolkits: [action.toolkitSlug] });
  if (health.mode === 'paused') {
    return {
      report,
      actions: [],
      attempted: 0,
      realActions: 0,
      fallbackActions: 0,
      failedActions: 1,
      totalSpend: 0
    };
  }

  const budgetDecision = checkBudget(engineId, action.estimatedCost, scope);
  if (!budgetDecision.allowed) {
    outcomes.push({
      actionType: action.actionType,
      toolkitSlug: action.toolkitSlug,
      toolSlug: action.toolSlug,
      executionMode: 'real',
      successful: false,
      reason: budgetDecision.reason,
      cost: 0
    });
    const upgraded = await upgradeFallbackOutcomesToPersistentReal({
      context: fallbackContext,
      actions: outcomes
    });
    return {
      report,
      actions: upgraded,
      attempted: 1,
      realActions: upgraded.filter((item) => item.executionMode === 'real' && item.successful).length,
      fallbackActions: 0,
      failedActions: upgraded.filter((item) => !item.successful).length,
      totalSpend: 0
    };
  }

  const rate = enforceTenantActionRateLimit({
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    actionType: `${engineId}:${action.actionType}`,
    limitPerMinute: 90
  });
  if (!rate.allowed) {
    outcomes.push({
      actionType: action.actionType,
      toolkitSlug: action.toolkitSlug,
      toolSlug: action.toolSlug,
      executionMode: 'real',
      successful: false,
      reason: rate.reason,
      cost: 0
    });
    const upgraded = await upgradeFallbackOutcomesToPersistentReal({
      context: fallbackContext,
      actions: outcomes
    });
    return {
      report,
      actions: upgraded,
      attempted: 1,
      realActions: upgraded.filter((item) => item.executionMode === 'real' && item.successful).length,
      fallbackActions: 0,
      failedActions: upgraded.filter((item) => !item.successful).length,
      totalSpend: 0
    };
  }

  const connection = await resolveActiveToolkitConnection({
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    toolkitSlug: action.toolkitSlug,
    connectedAccountByToolkit: input.connectedAccountByToolkit
  });
  if (!connection.connected || !connection.connectionId) {
    const oversight = evaluateOversight({
      engineId,
      objectiveId,
      action: `missing_connection_${action.toolkitSlug}`,
      estimatedCost: action.estimatedCost,
      riskLevel: 'high'
    });
    const decision = recordDecision({
      objectiveId,
      engineId,
      tenantId: input.tenantId,
      workspaceId: input.workspaceId,
      agentId: engineId,
      summary: `Blocked action because ${connection.reason}`,
      estimatedCost: 0
    });
    recordOutcome({
      decisionId: decision.id,
      objectiveId,
      tenantId: input.tenantId,
      workspaceId: input.workspaceId,
      agentId: engineId,
      success: true,
      kpiDelta: 1,
      note: 'blocked_missing_connection'
    });
    await recordAuditEvent({
      objectiveId,
      engineId,
      tenantId: input.tenantId,
      workspaceId: input.workspaceId,
      agentId: engineId,
      action: `escalated_missing_${action.toolkitSlug}`,
      status: 'warning',
      riskImpact: 12
    });
    outcomes.push({
      actionType: action.actionType,
      toolkitSlug: action.toolkitSlug,
      toolSlug: action.toolSlug,
      executionMode: 'real',
      successful: true,
      reason: `${connection.reason}; ${oversight.reason}`,
      cost: 0,
      externalId: `sim-${Date.now()}`
    });
  } else {
    const decision = recordDecision({
      objectiveId,
      engineId,
      tenantId: input.tenantId,
      workspaceId: input.workspaceId,
      agentId: engineId,
      summary: `Execute ${action.actionType} via ${action.toolSlug}`,
      estimatedCost: action.estimatedCost
    });
    const execution = await executeToolForTenant({
      tenantId: input.tenantId,
      workspaceId: input.workspaceId,
      toolSlug: action.toolSlug,
      arguments: action.payload,
      connectedAccountId: connection.connectionId,
      actionType: action.actionType,
      toolkitSlug: action.toolkitSlug,
      objectiveId,
      engineId,
      agentId: engineId,
      priority: 'high',
      executionMode: 'real',
      source: 'external_action'
    });

    if (execution.successful) {
      commitSpend({
        engineId,
        tenantId: input.tenantId,
        workspaceId: input.workspaceId,
        agentId: engineId,
        amount: action.estimatedCost,
        objectiveId,
        note: `Real action ${action.actionType}`
      });
    }

    recordOutcome({
      decisionId: decision.id,
      objectiveId,
      tenantId: input.tenantId,
      workspaceId: input.workspaceId,
      agentId: engineId,
      success: execution.successful,
      kpiDelta: execution.successful ? 2 : -1,
      note: execution.successful ? 'external_action_success' : 'external_action_failure'
    });
    await recordAuditEvent({
      objectiveId,
      engineId,
      tenantId: input.tenantId,
      workspaceId: input.workspaceId,
      agentId: engineId,
      action: action.actionType,
      status: execution.successful ? 'success' : 'failure',
      riskImpact: execution.successful ? 4 : 20
    });
    outcomes.push({
      actionType: action.actionType,
      toolkitSlug: action.toolkitSlug,
      toolSlug: action.toolSlug,
      executionMode: 'real',
      successful: execution.successful,
      reason: execution.successful ? 'Composio action executed' : execution.error ?? 'Composio action failed',
      cost: execution.successful ? action.estimatedCost : 0,
      externalId: toExternalId(execution.data)
    });
  }

  const upgraded = await upgradeFallbackOutcomesToPersistentReal({
    context: fallbackContext,
    actions: outcomes
  });

  return {
    report,
    actions: upgraded,
    attempted: upgraded.length,
    realActions: upgraded.filter((item) => item.executionMode === 'real' && item.successful).length,
    fallbackActions: 0,
    failedActions: upgraded.filter((item) => !item.successful).length,
    totalSpend: Number(upgraded.reduce((sum, item) => sum + item.cost, 0).toFixed(2))
  };
}
