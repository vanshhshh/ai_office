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

export interface Mention {
  id: string;
  source: 'news' | 'social' | 'review' | 'community';
  sentiment: number;
  reach: number;
  topic: string;
  timestamp: string;
}

export interface ReputationSnapshot {
  reputationScore: number;
  positiveMentions: number;
  negativeMentions: number;
  weightedSentiment: number;
}

export interface ReputationRisk {
  id: string;
  severity: 'low' | 'medium' | 'high';
  reason: string;
  recommendedAction: string;
}

export interface CompetitorSignal {
  competitor: string;
  momentum: number;
  category: string;
}

export interface MarketShiftAlert {
  competitor: string;
  urgency: 'watch' | 'act_now';
  summary: string;
}

export interface ReputationExternalAction {
  actionType: string;
  toolkitSlug: string;
  toolSlug: string;
  executionMode: 'real';
  successful: boolean;
  reason: string;
  cost: number;
  externalId?: string;
}

export interface ReputationMonitoringRealResult {
  snapshot: ReputationSnapshot;
  risks: ReputationRisk[];
  shifts: MarketShiftAlert[];
  actions: ReputationExternalAction[];
  attempted: number;
  realActions: number;
  fallbackActions: number;
  failedActions: number;
  totalSpend: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function buildReputationSnapshot(mentions: Mention[]): ReputationSnapshot {
  if (mentions.length === 0) {
    return {
      reputationScore: 50,
      positiveMentions: 0,
      negativeMentions: 0,
      weightedSentiment: 0
    };
  }

  const positiveMentions = mentions.filter((mention) => mention.sentiment >= 0).length;
  const negativeMentions = mentions.filter((mention) => mention.sentiment < 0).length;

  const weightedSentimentRaw = mentions.reduce(
    (sum, mention) => sum + mention.sentiment * Math.max(1, Math.log10(mention.reach + 10)),
    0
  );

  const weightedSentiment = Number((weightedSentimentRaw / mentions.length).toFixed(2));
  const reputationScore = clamp(Number((50 + weightedSentiment * 8).toFixed(2)), 0, 100);

  return {
    reputationScore,
    positiveMentions,
    negativeMentions,
    weightedSentiment
  };
}

export function detectReputationRisks(mentions: Mention[]): ReputationRisk[] {
  const risks: ReputationRisk[] = [];

  for (const mention of mentions) {
    if (mention.sentiment <= -0.6 && mention.reach >= 50000) {
      risks.push({
        id: mention.id,
        severity: 'high',
        reason: 'High-reach negative mention detected',
        recommendedAction: 'Issue public clarification and direct remediation update'
      });
      continue;
    }

    if (mention.sentiment <= -0.4 && mention.reach >= 15000) {
      risks.push({
        id: mention.id,
        severity: 'medium',
        reason: 'Medium-reach negative mention could escalate',
        recommendedAction: 'Prepare response playbook and monitor spread'
      });
      continue;
    }

    if (mention.sentiment < -0.3) {
      risks.push({
        id: mention.id,
        severity: 'low',
        reason: 'Localized negative sentiment observed',
        recommendedAction: 'Track topic trend and improve support messaging'
      });
    }
  }

  return risks;
}

export function detectMarketShifts(signals: CompetitorSignal[]): MarketShiftAlert[] {
  return signals
    .filter((signal) => signal.momentum >= 55)
    .map((signal) => ({
      competitor: signal.competitor,
      urgency: signal.momentum >= 75 ? 'act_now' : 'watch',
      summary: `${signal.competitor} gaining momentum in ${signal.category} with score ${signal.momentum}`
    }));
}

function toExternalId(data: Record<string, unknown>): string | undefined {
  if (typeof data.id === 'string') {
    return data.id;
  }
  if (typeof data.messageId === 'string') {
    return data.messageId;
  }
  return undefined;
}

export async function runReputationMonitoringReal(input: {
  tenantId: string;
  workspaceId: string;
  objectiveId?: string;
  mentions: Mention[];
  signals: CompetitorSignal[];
  connectedAccountByToolkit?: Record<string, string>;
}): Promise<ReputationMonitoringRealResult> {
  const objectiveId = input.objectiveId ?? `reputation-monitoring-${Date.now()}`;
  const engineId = 'reputation-monitoring';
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
      monthlyCeiling: 160_000,
      currency: 'INR'
    });
  }

  const snapshot = buildReputationSnapshot(input.mentions);
  const risks = detectReputationRisks(input.mentions);
  const shifts = detectMarketShifts(input.signals);

  const action = {
    actionType: 'publish_reputation_summary',
    toolkitSlug: 'slack',
    toolSlug: 'SLACK_SEND_MESSAGE',
    estimatedCost: 7,
    payload: {
      message: `Reputation score=${snapshot.reputationScore}; risks=${risks.length}; shifts=${shifts.length}`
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
      snapshot,
      risks,
      shifts,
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
      snapshot,
      risks,
      shifts,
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
    limitPerMinute: 90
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
      snapshot,
      risks,
      shifts,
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
      snapshot,
      risks,
      shifts,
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
    snapshot,
    risks,
    shifts,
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
