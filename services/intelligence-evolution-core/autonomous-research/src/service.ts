import { executeToolForTenant } from '../../../../packages/composio-integration/src';
import {
  checkBudget,
  commitSpend,
  configureBudget,
  getBudgetState
} from '../../../autonomy-control-layer/budget-governor/src/service';
import { recordAuditEvent } from '../../../governance-risk-engine/audit-risk-intelligence/src/service';
import { enforceTenantActionRateLimit, resolveActiveToolkitConnection } from '../../../integrations-core/src/action-runner';
import {
  checkCriticalToolkitHealth,
  resolveBlockedActionWithPersistentFallback
} from '../../../integrations-core/src/autonomy-fallback';
import { recordDecision, recordOutcome } from '../../knowledge-graph/src/service';

export interface CapabilityMetric {
  capability: string;
  currentScore: number;
  targetScore: number;
  strategicImpact: number;
}

export interface CapabilityGap {
  capability: string;
  gap: number;
  severity: 'low' | 'medium' | 'high';
}

export interface ResearchExperiment {
  id: string;
  title: string;
  capability: string;
  hypothesis: string;
  expectedLift: number;
  effort: number;
  priorityScore: number;
}

export interface UpgradeProposal {
  capability: string;
  upgradeType: 'model' | 'prompt' | 'tooling' | 'workflow';
  reason: string;
  expectedLift: number;
}

export interface AutonomousResearchExternalAction {
  actionType: string;
  toolkitSlug: string;
  toolSlug: string;
  executionMode: 'real';
  successful: boolean;
  reason: string;
  cost: number;
  externalId?: string;
}

export interface AutonomousResearchRealResult {
  gaps: CapabilityGap[];
  backlog: ResearchExperiment[];
  upgrades: UpgradeProposal[];
  prioritized: ResearchExperiment[];
  actions: AutonomousResearchExternalAction[];
  attempted: number;
  realActions: number;
  fallbackActions: number;
  failedActions: number;
  totalSpend: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function detectCapabilityGaps(metrics: CapabilityMetric[]): CapabilityGap[] {
  return metrics
    .map((metric) => {
      const gap = clamp(metric.targetScore - metric.currentScore, 0, 100);
      const severity: CapabilityGap['severity'] = gap >= 25 ? 'high' : gap >= 12 ? 'medium' : 'low';

      return {
        capability: metric.capability,
        gap,
        severity
      };
    })
    .sort((a, b) => b.gap - a.gap);
}

export function generateResearchBacklog(
  metrics: CapabilityMetric[],
  gaps: CapabilityGap[]
): ResearchExperiment[] {
  return gaps.map((gap, index) => {
    const metric = metrics.find((item) => item.capability === gap.capability);
    const impact = metric?.strategicImpact ?? 50;
    const expectedLift = Number((gap.gap * 0.55).toFixed(2));
    const effort = clamp(20 + gap.gap * 1.1, 20, 90);
    const priorityScore = Number((impact * 0.7 + gap.gap * 1.2 - effort * 0.4).toFixed(2));

    return {
      id: `exp-${index + 1}-${gap.capability.replace(/\s+/g, '-').toLowerCase()}`,
      title: `Improve ${gap.capability}`,
      capability: gap.capability,
      hypothesis: `Targeted interventions can improve ${gap.capability} by at least ${expectedLift} points`,
      expectedLift,
      effort,
      priorityScore
    };
  });
}

export function recommendUpgrades(
  gaps: CapabilityGap[],
  experiments: ResearchExperiment[]
): UpgradeProposal[] {
  return gaps.map((gap) => {
    const experiment = experiments.find((item) => item.capability === gap.capability);
    const upgradeType: UpgradeProposal['upgradeType'] =
      gap.severity === 'high'
        ? 'model'
        : gap.severity === 'medium'
        ? 'workflow'
        : 'prompt';

    return {
      capability: gap.capability,
      upgradeType,
      reason:
        gap.severity === 'high'
          ? 'High severity gap requires stronger model capability baseline'
          : gap.severity === 'medium'
          ? 'Workflow tuning can close medium gap efficiently'
          : 'Prompt-level tuning is sufficient for low gap',
      expectedLift: experiment?.expectedLift ?? Number((gap.gap * 0.4).toFixed(2))
    };
  });
}

export function prioritizeExperiments(
  experiments: ResearchExperiment[],
  maxItems: number
): ResearchExperiment[] {
  return [...experiments]
    .sort((a, b) => b.priorityScore - a.priorityScore)
    .slice(0, Math.max(0, maxItems));
}

function toExternalId(data: Record<string, unknown>): string | undefined {
  if (typeof data.id === 'string') {
    return data.id;
  }
  if (typeof data.issueId === 'string') {
    return data.issueId;
  }
  return undefined;
}

export async function runAutonomousResearchReal(input: {
  tenantId: string;
  workspaceId: string;
  objectiveId?: string;
  metrics: CapabilityMetric[];
  maxPrioritizedExperiments?: number;
  connectedAccountByToolkit?: Record<string, string>;
}): Promise<AutonomousResearchRealResult> {
  const objectiveId = input.objectiveId ?? `autonomous-research-${Date.now()}`;
  const engineId = 'autonomous-research';
  const scope = {
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    agentId: engineId
  };

  if (!getBudgetState(engineId, scope)) {
    configureBudget({
      engineId,
      tenantId: input.tenantId,
      workspaceId: input.workspaceId,
      agentId: engineId,
      monthlyCeiling: 170_000,
      currency: 'INR'
    });
  }

  const gaps = detectCapabilityGaps(input.metrics);
  const backlog = generateResearchBacklog(input.metrics, gaps);
  const upgrades = recommendUpgrades(gaps, backlog);
  const prioritized = prioritizeExperiments(backlog, input.maxPrioritizedExperiments ?? 3);

  const top = prioritized[0];
  const action = {
    actionType: 'publish_research_experiment',
    toolkitSlug: 'linear',
    toolSlug: 'LINEAR_CREATE_ISSUE',
    estimatedCost: 9,
    payload: {
      title: top ? `Research: ${top.title}` : 'Research backlog checkpoint',
      description: `Gaps=${gaps.length}; Prioritized=${prioritized.length}; TopExpectedLift=${top?.expectedLift ?? 0}`
    }
  } as const;

  const fallbackContext = {
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    objectiveId,
    engineId,
    connectedAccountByToolkit: input.connectedAccountByToolkit
  };

  const health = await checkCriticalToolkitHealth({
    context: fallbackContext,
    toolkits: [action.toolkitSlug]
  });
  if (health.mode === 'paused') {
    return {
      gaps,
      backlog,
      upgrades,
      prioritized,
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
    const fallback = await resolveBlockedActionWithPersistentFallback({
      context: fallbackContext,
      actionType: action.actionType,
      toolkitSlug: action.toolkitSlug,
      toolSlug: action.toolSlug,
      payload: action.payload as Record<string, unknown>,
      blockReason: budgetDecision.reason,
      blockCode: 'budget_block'
    });
    return {
      gaps,
      backlog,
      upgrades,
      prioritized,
      actions: [
        {
          actionType: action.actionType,
          toolkitSlug: action.toolkitSlug,
          toolSlug: action.toolSlug,
          executionMode: fallback.executionMode,
          successful: fallback.successful,
          reason: fallback.reason,
          cost: 0,
          externalId: fallback.externalId
        }
      ],
      attempted: 1,
      realActions: fallback.successful ? 1 : 0,
      fallbackActions: 0,
      failedActions: fallback.successful ? 0 : 1,
      totalSpend: 0
    };
  }

  const rate = enforceTenantActionRateLimit({
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    actionType: `${engineId}:${action.actionType}`,
    limitPerMinute: 80
  });
  if (!rate.allowed) {
    const fallback = await resolveBlockedActionWithPersistentFallback({
      context: fallbackContext,
      actionType: action.actionType,
      toolkitSlug: action.toolkitSlug,
      toolSlug: action.toolSlug,
      payload: action.payload as Record<string, unknown>,
      blockReason: rate.reason,
      blockCode: 'policy_block'
    });
    return {
      gaps,
      backlog,
      upgrades,
      prioritized,
      actions: [
        {
          actionType: action.actionType,
          toolkitSlug: action.toolkitSlug,
          toolSlug: action.toolSlug,
          executionMode: fallback.executionMode,
          successful: fallback.successful,
          reason: fallback.reason,
          cost: 0,
          externalId: fallback.externalId
        }
      ],
      attempted: 1,
      realActions: fallback.successful ? 1 : 0,
      fallbackActions: 0,
      failedActions: fallback.successful ? 0 : 1,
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
    const fallback = await resolveBlockedActionWithPersistentFallback({
      context: fallbackContext,
      actionType: action.actionType,
      toolkitSlug: action.toolkitSlug,
      toolSlug: action.toolSlug,
      payload: action.payload as Record<string, unknown>,
      blockReason: connection.reason,
      blockCode: 'missing_connection'
    });
    return {
      gaps,
      backlog,
      upgrades,
      prioritized,
      actions: [
        {
          actionType: action.actionType,
          toolkitSlug: action.toolkitSlug,
          toolSlug: action.toolSlug,
          executionMode: fallback.executionMode,
          successful: fallback.successful,
          reason: fallback.reason,
          cost: 0,
          externalId: fallback.externalId
        }
      ],
      attempted: 1,
      realActions: fallback.successful ? 1 : 0,
      fallbackActions: 0,
      failedActions: fallback.successful ? 0 : 1,
      totalSpend: 0
    };
  }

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
    arguments: action.payload as Record<string, unknown>,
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

  return {
    gaps,
    backlog,
    upgrades,
    prioritized,
    actions: [
      {
        actionType: action.actionType,
        toolkitSlug: action.toolkitSlug,
        toolSlug: action.toolSlug,
        executionMode: 'real',
        successful: execution.successful,
        reason: execution.successful
          ? 'Composio action executed'
          : execution.error ?? 'Composio action failed',
        cost: execution.successful ? action.estimatedCost : 0,
        externalId: toExternalId(execution.data)
      }
    ],
    attempted: 1,
    realActions: execution.successful ? 1 : 0,
    fallbackActions: 0,
    failedActions: execution.successful ? 0 : 1,
    totalSpend: execution.successful ? action.estimatedCost : 0
  };
}
