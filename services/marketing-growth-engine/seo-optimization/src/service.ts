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
import { recordDecision, recordOutcome } from '../../../intelligence-evolution-core/knowledge-graph/src/service';

export interface KeywordCluster {
  cluster: string;
  keywords: string[];
  avgDifficulty: number;
  intent: 'transactional' | 'commercial' | 'informational';
  monthlyVolume: number;
}

export interface SeoPlan {
  topic: string;
  market: string;
  clusters: KeywordCluster[];
  monthlyContentPieces: number;
}

export interface OrganicLeadForecast {
  projectedSessions: number;
  projectedLeads: number;
  conversionRate: number;
}

export interface SeoExternalAction {
  actionType: string;
  toolkitSlug: string;
  toolSlug: string;
  executionMode: 'real';
  successful: boolean;
  reason: string;
  cost: number;
  externalId?: string;
}

export interface SeoOptimizationRealResult {
  plan: SeoPlan;
  forecast: OrganicLeadForecast;
  recommendations: string[];
  actions: SeoExternalAction[];
  attempted: number;
  realActions: number;
  fallbackActions: number;
  failedActions: number;
  totalSpend: number;
}

export function buildKeywordPlan(input: {
  topic: string;
  market: string;
  monthlyContentPieces: number;
}): SeoPlan {
  const baseVolume = Math.max(1200, input.monthlyContentPieces * 1400);

  const clusters: KeywordCluster[] = [
    {
      cluster: 'high-intent service terms',
      keywords: [`${input.topic} agency`, `${input.topic} services`, `${input.topic} consulting`],
      avgDifficulty: 48,
      intent: 'transactional',
      monthlyVolume: Math.floor(baseVolume * 0.34)
    },
    {
      cluster: 'solution comparison terms',
      keywords: [`best ${input.topic} tools`, `${input.topic} platform comparison`, `${input.topic} alternatives`],
      avgDifficulty: 44,
      intent: 'commercial',
      monthlyVolume: Math.floor(baseVolume * 0.28)
    },
    {
      cluster: 'education and strategy terms',
      keywords: [`${input.topic} strategy`, `${input.topic} playbook`, `${input.topic} checklist`],
      avgDifficulty: 36,
      intent: 'informational',
      monthlyVolume: Math.floor(baseVolume * 0.38)
    }
  ];

  return {
    topic: input.topic,
    market: input.market,
    clusters,
    monthlyContentPieces: input.monthlyContentPieces
  };
}

export function estimateOrganicLeads(
  plan: SeoPlan,
  input: {
    domainAuthority: number;
    conversionRate: number;
  }
): OrganicLeadForecast {
  const authorityFactor = Math.max(0.35, Math.min(1.2, input.domainAuthority / 60));
  const projectedSessions = Math.floor(
    plan.clusters.reduce((sum, cluster) => sum + cluster.monthlyVolume, 0) * authorityFactor
  );

  const conversionRate = Math.max(0.005, Math.min(0.2, input.conversionRate));
  const projectedLeads = Math.floor(projectedSessions * conversionRate);

  return {
    projectedSessions,
    projectedLeads,
    conversionRate
  };
}

export function createLandingPageRecommendations(plan: SeoPlan): string[] {
  return [
    `Create a dedicated ${plan.topic} solution page for ${plan.market} with clear ROI proof.`,
    'Add channel-specific proof blocks (case studies, benchmarks, before/after conversion lift).',
    'Map each keyword cluster to one landing page section with a direct CTA.',
    'Reduce form friction to 4 fields and include instant scheduling options.'
  ];
}

function toExternalId(data: Record<string, unknown>): string | undefined {
  if (typeof data.id === 'string') {
    return data.id;
  }
  if (typeof data.pageId === 'string') {
    return data.pageId;
  }
  if (typeof data.rowId === 'string') {
    return data.rowId;
  }
  return undefined;
}

export async function runSeoOptimizationReal(input: {
  tenantId: string;
  workspaceId: string;
  objectiveId?: string;
  topic: string;
  market: string;
  monthlyContentPieces: number;
  domainAuthority: number;
  conversionRate: number;
  connectedAccountByToolkit?: Record<string, string>;
}): Promise<SeoOptimizationRealResult> {
  const objectiveId = input.objectiveId ?? `seo-optimization-${Date.now()}`;
  const engineId = 'seo-optimization';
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
      monthlyCeiling: 150_000,
      currency: 'INR'
    });
  }

  const plan = buildKeywordPlan({
    topic: input.topic,
    market: input.market,
    monthlyContentPieces: input.monthlyContentPieces
  });
  const forecast = estimateOrganicLeads(plan, {
    domainAuthority: input.domainAuthority,
    conversionRate: input.conversionRate
  });
  const recommendations = createLandingPageRecommendations(plan);

  const action = {
    actionType: 'publish_seo_plan',
    toolkitSlug: 'notion',
    toolSlug: 'NOTION_CREATE_PAGE',
    estimatedCost: 8,
    payload: {
      title: `SEO plan: ${plan.topic} (${plan.market})`,
      content: `ProjectedSessions=${forecast.projectedSessions}; ProjectedLeads=${forecast.projectedLeads}; Recommendations=${recommendations.length}`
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
      plan,
      forecast,
      recommendations,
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
      plan,
      forecast,
      recommendations,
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
      plan,
      forecast,
      recommendations,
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
      plan,
      forecast,
      recommendations,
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
    plan,
    forecast,
    recommendations,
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
