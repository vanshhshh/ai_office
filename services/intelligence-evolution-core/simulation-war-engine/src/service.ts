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

export interface StrategyOption {
  id: string;
  name: string;
  aggressiveness: number;
  innovationBias: number;
  costIntensity: number;
}

export interface ScenarioAssumption {
  name: string;
  marketGrowthPct: number;
  competitivePressure: number;
  regulatoryDrag: number;
}

export interface StrategyOutcome {
  strategyId: string;
  revenueUpside: number;
  riskIndex: number;
  resilienceScore: number;
  confidence: number;
}

export interface RecommendedStrategy {
  strategyId: string;
  reason: string;
  score: number;
}

export interface SimulationWarExternalAction {
  actionType: string;
  toolkitSlug: string;
  toolSlug: string;
  executionMode: 'real';
  successful: boolean;
  reason: string;
  cost: number;
  externalId?: string;
}

export interface SimulationWarEngineRealResult {
  outcomes: StrategyOutcome[];
  recommendation: RecommendedStrategy | null;
  volatility: number;
  actions: SimulationWarExternalAction[];
  attempted: number;
  realActions: number;
  fallbackActions: number;
  failedActions: number;
  totalSpend: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function runScenario(
  assumption: ScenarioAssumption,
  strategies: StrategyOption[]
): StrategyOutcome[] {
  return strategies.map((strategy) => {
    const revenueUpside = Number(
      (
        assumption.marketGrowthPct * 0.8 +
        strategy.innovationBias * 1.1 -
        strategy.costIntensity * 0.6
      ).toFixed(2)
    );

    const riskIndex = clamp(
      Number(
        (
          assumption.competitivePressure * 0.6 +
          assumption.regulatoryDrag * 0.55 +
          strategy.aggressiveness * 0.45 +
          strategy.costIntensity * 0.35
        ).toFixed(2)
      ),
      0,
      100
    );

    const resilienceScore = clamp(
      Number(
        (
          100 -
          riskIndex * 0.65 +
          (100 - strategy.costIntensity) * 0.18 +
          strategy.innovationBias * 0.2
        ).toFixed(2)
      ),
      0,
      100
    );

    const confidence = clamp(
      Number(
        (
          50 +
          assumption.marketGrowthPct * 0.5 -
          assumption.regulatoryDrag * 0.35 -
          Math.abs(strategy.aggressiveness - 60) * 0.25
        ).toFixed(2)
      ),
      10,
      95
    );

    return {
      strategyId: strategy.id,
      revenueUpside,
      riskIndex,
      resilienceScore,
      confidence
    };
  });
}

export function pickBestStrategy(
  outcomes: StrategyOutcome[],
  riskTolerance: 'low' | 'medium' | 'high'
): RecommendedStrategy | null {
  if (outcomes.length === 0) {
    return null;
  }

  const riskWeight = riskTolerance === 'low' ? 0.9 : riskTolerance === 'medium' ? 0.65 : 0.4;
  const upsideWeight = riskTolerance === 'low' ? 0.45 : riskTolerance === 'medium' ? 0.65 : 0.85;

  const scored = outcomes.map((outcome) => {
    const score = Number(
      (
        outcome.revenueUpside * upsideWeight +
        outcome.resilienceScore * 0.45 +
        outcome.confidence * 0.25 -
        outcome.riskIndex * riskWeight
      ).toFixed(2)
    );

    return {
      outcome,
      score
    };
  });

  const best = scored.sort((a, b) => b.score - a.score)[0];

  return {
    strategyId: best.outcome.strategyId,
    reason: `Selected for strongest composite score under ${riskTolerance}-risk tolerance`,
    score: best.score
  };
}

export function scenarioVolatility(outcomes: StrategyOutcome[]): number {
  if (outcomes.length === 0) {
    return 0;
  }

  const riskSpread = Math.max(...outcomes.map((item) => item.riskIndex)) - Math.min(...outcomes.map((item) => item.riskIndex));
  const upsideSpread = Math.max(...outcomes.map((item) => item.revenueUpside)) - Math.min(...outcomes.map((item) => item.revenueUpside));
  return Number((riskSpread * 0.6 + upsideSpread * 0.4).toFixed(2));
}

function toExternalId(data: Record<string, unknown>): string | undefined {
  if (typeof data.id === 'string') {
    return data.id;
  }
  if (typeof data.pageId === 'string') {
    return data.pageId;
  }
  return undefined;
}

export async function runSimulationWarEngineReal(input: {
  tenantId: string;
  workspaceId: string;
  objectiveId?: string;
  assumption: ScenarioAssumption;
  strategies: StrategyOption[];
  riskTolerance: 'low' | 'medium' | 'high';
  connectedAccountByToolkit?: Record<string, string>;
}): Promise<SimulationWarEngineRealResult> {
  const objectiveId = input.objectiveId ?? `simulation-war-engine-${Date.now()}`;
  const engineId = 'simulation-war-engine';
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
      monthlyCeiling: 180_000,
      currency: 'INR'
    });
  }

  const outcomes = runScenario(input.assumption, input.strategies);
  const recommendation = pickBestStrategy(outcomes, input.riskTolerance);
  const volatility = scenarioVolatility(outcomes);

  const action = {
    actionType: 'publish_scenario_strategy_memo',
    toolkitSlug: 'notion',
    toolSlug: 'NOTION_CREATE_PAGE',
    estimatedCost: 13,
    payload: {
      title: `Scenario memo: ${input.assumption.name}`,
      content: `Outcomes=${outcomes.length}; Recommendation=${recommendation?.strategyId ?? 'none'}; Volatility=${volatility}`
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
      outcomes,
      recommendation,
      volatility,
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
      outcomes,
      recommendation,
      volatility,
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
    limitPerMinute: 70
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
      outcomes,
      recommendation,
      volatility,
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
      outcomes,
      recommendation,
      volatility,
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
    outcomes,
    recommendation,
    volatility,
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
