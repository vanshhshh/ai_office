import {
  agentRegistry,
  createComposioToolProvider,
  evaluateExecutionGuards,
  executeExternalActionStep,
  isAgentCritical,
  toolkitsAtOrAboveCriticality,
  type AgentProfile,
  type TenantConcurrencyState,
  type TenantTokenState
} from '../../../../packages/agent-framework/src';
import {
  initializeObservability,
  recordCycleExecution,
  shouldPauseNonCriticalAgent,
  startTelemetrySpan
} from '../../../../packages/observability-plane/src';
import { orchestrateObjective, type AgentCandidate } from '../../../ai-engineering-core/multi-agent-orchestrator/src/service';
import { checkBudget, commitSpend, configureBudget, getBudgetState } from '../../../autonomy-control-layer/budget-governor/src/service';
import {
  createGoal,
  markGoalAtRisk,
  recordGoalKpi,
  type GoalComparator
} from '../../../autonomy-control-layer/goal-objective-engine/src/service';
import { evaluateOversight, type RiskLevel } from '../../../autonomy-control-layer/human-oversight-console/src/service';
import { recordAuditEvent } from '../../../governance-risk-engine/audit-risk-intelligence/src/service';
import {
  checkCriticalToolkitHealth,
  resolveBlockedActionWithPersistentFallback
} from '../../../integrations-core/src/autonomy-fallback';
import { connectedToolkitSlugs } from '../../../integrations-core/src/service';
import { linkEntities, recordDecision, recordOutcome } from '../../../intelligence-evolution-core/knowledge-graph/src/service';
import {
  detectRegressions,
  evaluateEngines,
  generateOptimizationRecommendations,
  portfolioScore,
  type EngineEvaluation,
  type EngineMetric,
  type OptimizationRecommendation,
  type RegressionAlert
} from '../../../intelligence-evolution-core/performance-evaluation/src/service';

export interface ExecutiveCycleInput {
  title: string;
  requiredCapability: string;
  ownerEngineId: string;
  targetValue: number;
  comparator: GoalComparator;
  budgetCeiling: number;
  candidateAgents: AgentCandidate[];
  riskLevel: RiskLevel;
  expectedKpiDelta: number;
}

export interface ExecutiveCycleResult {
  objectiveId: string;
  status: 'completed' | 'blocked';
  selectedAgentId?: string;
  reason: string;
  spendCommitted: number;
  resultingKpiValue: number;
}

export type EnterpriseAutonomyStatus =
  | 'executed'
  | 'advisory'
  | 'degraded'
  | 'blocked';

interface AgentExternalActionConfig {
  toolkits: string[];
  toolSlug: string;
  payloadTemplate: Record<string, unknown>;
}

export interface EnterpriseAgentConfig {
  id: string;
  domain: string;
  autonomyLevel: 1 | 2 | 3 | 4;
  capabilities: string[];
  maxCostPerRun: number;
  runCost: number;
  monthlyBudget: number;
  goalTarget: number;
  riskLevel: RiskLevel;
  externalAction?: AgentExternalActionConfig;
}

export interface EnterpriseAgentAutonomyResult {
  agentId: string;
  objectiveId: string;
  status: EnterpriseAutonomyStatus;
  reason: string;
  spendCommitted: number;
  goalKpiValue: number;
  requiredToolkits: string[];
  usedExternalAction: boolean;
}

export interface EnterpriseAutonomyCycleInput {
  tenantId: string;
  workspaceId: string;
  tokenState?: TenantTokenState;
  concurrencyState?: TenantConcurrencyState;
  connectedToolkits?: string[];
  disableExternalActions?: boolean;
}

export interface EnterpriseAutonomyCycleResult {
  tenantId: string;
  workspaceId: string;
  startedAt: string;
  finishedAt: string;
  results: EnterpriseAgentAutonomyResult[];
  totals: {
    totalAgents: number;
    executed: number;
    advisory: number;
    degraded: number;
    blocked: number;
    totalSpend: number;
    connectedToolkits: string[];
    realExternalActions: number;
    fallbackExternalActions: number;
  };
  evaluations: EngineEvaluation[];
  regressions: RegressionAlert[];
  recommendations: OptimizationRecommendation[];
  portfolioScore: number;
}

function enterpriseAgent(
  id: string,
  domain: string,
  autonomyLevel: 1 | 2 | 3 | 4,
  capabilities: string[],
  runCost: number,
  monthlyBudget: number,
  goalTarget: number,
  riskLevel: RiskLevel,
  externalAction?: AgentExternalActionConfig
): EnterpriseAgentConfig {
  return {
    id,
    domain,
    autonomyLevel,
    capabilities,
    maxCostPerRun: Math.max(runCost * 2, 5_000),
    runCost,
    monthlyBudget,
    goalTarget,
    riskLevel,
    externalAction
  };
}

const ENTERPRISE_AGENT_CATALOG: EnterpriseAgentConfig[] = [
  enterpriseAgent('executive-orchestrator', 'executive-layer', 4, ['strategy_orchestration', 'allocation'], 8_500, 280_000, 15, 'medium'),
  enterpriseAgent('universal-intelligence', 'executive-layer', 3, ['research', 'consulting', 'analysis'], 5_000, 180_000, 12, 'low', {
    toolkits: ['notion'],
    toolSlug: 'NOTION_CREATE_PAGE',
    payloadTemplate: {
      title: 'Universal intelligence cycle memo',
      content: 'Autonomous cycle knowledge memo'
    }
  }),
  enterpriseAgent('lead-intelligence', 'revenue-sales-engine', 3, ['lead_generation', 'lead_scoring'], 4_200, 220_000, 16, 'low', {
    toolkits: ['hubspot'],
    toolSlug: 'HUBSPOT_CREATE_CONTACT',
    payloadTemplate: {
      source: 'autonomous-cycle'
    }
  }),
  enterpriseAgent('outreach-communication', 'revenue-sales-engine', 3, ['outreach_automation', 'followups'], 4_800, 260_000, 18, 'low', {
    toolkits: ['gmail'],
    toolSlug: 'GMAIL_SEND_EMAIL',
    payloadTemplate: {
      subject: 'Autonomous outreach ping',
      body: 'This is an automated agent cycle verification message.'
    }
  }),
  enterpriseAgent('sales-execution', 'revenue-sales-engine', 3, ['crm_execution', 'forecasting'], 5_400, 300_000, 16, 'low', {
    toolkits: ['hubspot'],
    toolSlug: 'HUBSPOT_CREATE_DEAL',
    payloadTemplate: {
      stage: 'qualified',
      source: 'autonomous-cycle'
    }
  }),
  enterpriseAgent('content-social', 'marketing-growth-engine', 3, ['content_generation', 'social_distribution'], 3_900, 180_000, 15, 'low', {
    toolkits: ['linkedin'],
    toolSlug: 'LINKEDIN_CREATE_POST',
    payloadTemplate: {
      text: 'Autonomous content cycle validation post'
    }
  }),
  enterpriseAgent('paid-ads', 'marketing-growth-engine', 3, ['campaign_launch', 'budget_optimization'], 6_200, 400_000, 14, 'low', {
    toolkits: ['googleads'],
    toolSlug: 'GOOGLEADS_CREATE_CAMPAIGN',
    payloadTemplate: {
      name: 'Autonomous Cycle Campaign',
      objective: 'lead_generation'
    }
  }),
  enterpriseAgent('seo-optimization', 'marketing-growth-engine', 3, ['seo_planning', 'funnel_optimization'], 3_200, 150_000, 12, 'low', {
    toolkits: ['notion'],
    toolSlug: 'NOTION_CREATE_PAGE',
    payloadTemplate: {
      title: 'SEO cycle plan',
      content: 'Autonomous SEO keyword and funnel plan'
    }
  }),
  enterpriseAgent('fullstack-dev', 'product-development-engine', 3, ['product_delivery', 'api_build'], 7_200, 280_000, 12, 'medium'),
  enterpriseAgent('devops-reliability', 'product-development-engine', 3, ['deployment', 'observability'], 6_800, 240_000, 12, 'medium'),
  enterpriseAgent('performance-security', 'product-development-engine', 3, ['security_audit', 'performance_optimization'], 6_500, 220_000, 11, 'medium'),
  enterpriseAgent('design-ux', 'creative-brand-engine', 3, ['ux_research', 'ui_design'], 3_400, 140_000, 11, 'low'),
  enterpriseAgent('multimedia-creation', 'creative-brand-engine', 3, ['video_assets', 'image_assets'], 3_600, 150_000, 11, 'low'),
  enterpriseAgent('brand-identity', 'creative-brand-engine', 3, ['brand_system', 'messaging'], 3_300, 140_000, 10, 'low'),
  enterpriseAgent('ai-engineering', 'ai-engineering-core', 3, ['rag', 'model_deployment'], 7_000, 260_000, 12, 'medium'),
  enterpriseAgent('prompt-intelligence', 'ai-engineering-core', 3, ['prompt_optimization', 'hallucination_control'], 4_100, 170_000, 12, 'low', {
    toolkits: ['linear'],
    toolSlug: 'LINEAR_CREATE_ISSUE',
    payloadTemplate: {
      title: 'Prompt optimization backlog item',
      description: 'Autonomous prompt-quality remediation task'
    }
  }),
  enterpriseAgent('multi-agent-orchestrator', 'ai-engineering-core', 4, ['agent_routing', 'workflow_coordination'], 6_000, 210_000, 14, 'medium'),
  enterpriseAgent('business-operations', 'operations-finance-engine', 3, ['sop_automation', 'workflow_health'], 3_200, 130_000, 10, 'low'),
  enterpriseAgent('finance-billing', 'operations-finance-engine', 2, ['invoice_ops', 'cashflow_tracking'], 3_500, 160_000, 10, 'low', {
    toolkits: ['stripe'],
    toolSlug: 'STRIPE_CREATE_INVOICE',
    payloadTemplate: {
      amount: 1000,
      currency: 'USD'
    }
  }),
  enterpriseAgent('supply-chain', 'operations-finance-engine', 2, ['vendor_management', 'inventory_forecast'], 3_700, 150_000, 10, 'low'),
  enterpriseAgent('hr-talent', 'operations-finance-engine', 2, ['hiring_pipeline', 'onboarding'], 3_100, 140_000, 10, 'low'),
  enterpriseAgent('healthcare-operations', 'industry-adaptation-engine', 3, ['appointments', 'preauth_workflow'], 3_600, 150_000, 11, 'medium', {
    toolkits: ['google_calendar'],
    toolSlug: 'GOOGLECALENDAR_CREATE_EVENT',
    payloadTemplate: {
      title: 'Autonomous patient workflow checkpoint',
      day: 'next_business_day'
    }
  }),
  enterpriseAgent('insurance-intelligence', 'industry-adaptation-engine', 3, ['underwriting', 'claims_routing'], 4_200, 170_000, 11, 'medium', {
    toolkits: ['asana'],
    toolSlug: 'ASANA_CREATE_TASK',
    payloadTemplate: {
      title: 'Autonomous underwriting review',
      description: 'Claims and underwriting checkpoint task'
    }
  }),
  enterpriseAgent('trade-logistics', 'industry-adaptation-engine', 3, ['shipment_coordination', 'rfq_matching'], 4_100, 170_000, 11, 'medium'),
  enterpriseAgent('hospitality-management', 'industry-adaptation-engine', 3, ['reservations', 'guest_revenue_ops'], 3_500, 150_000, 10, 'low'),
  enterpriseAgent('compliance-legal', 'governance-risk-engine', 1, ['policy_review', 'legal_advisory'], 0, 110_000, 8, 'low'),
  enterpriseAgent('security-zero-trust', 'governance-risk-engine', 2, ['access_policy', 'incident_triage'], 4_800, 190_000, 10, 'medium'),
  enterpriseAgent('audit-risk-intelligence', 'governance-risk-engine', 2, ['risk_scoring', 'audit_trail'], 4_500, 180_000, 10, 'medium'),
  enterpriseAgent('infrastructure-management', 'infrastructure-core', 3, ['infrastructure_scaling', 'backup_health'], 5_400, 230_000, 12, 'medium'),
  enterpriseAgent('service-support', 'infrastructure-core', 3, ['ticket_routing', 'sla_enforcement'], 3_200, 140_000, 10, 'low'),
  enterpriseAgent('performance-evaluation', 'intelligence-evolution-core', 4, ['evaluation', 'regression_detection'], 3_000, 140_000, 12, 'low', {
    toolkits: ['google_sheets'],
    toolSlug: 'GOOGLESHEETS_UPDATE_ROW',
    payloadTemplate: {
      rowKey: 'performance-evaluation-cycle',
      values: {
        source: 'autonomous-cycle'
      }
    }
  }),
  enterpriseAgent('knowledge-graph', 'intelligence-evolution-core', 3, ['knowledge_persistence', 'timeline_trace'], 3_200, 150_000, 11, 'low'),
  enterpriseAgent('reputation-monitoring', 'intelligence-evolution-core', 3, ['market_signal_tracking', 'brand_monitoring'], 3_500, 160_000, 11, 'low', {
    toolkits: ['slack'],
    toolSlug: 'SLACK_SEND_MESSAGE',
    payloadTemplate: {
      message: 'Autonomous reputation monitoring checkpoint'
    }
  }),
  enterpriseAgent('simulation-war-engine', 'intelligence-evolution-core', 3, ['scenario_simulation', 'counterfactual_planning'], 4_300, 180_000, 11, 'medium', {
    toolkits: ['notion'],
    toolSlug: 'NOTION_CREATE_PAGE',
    payloadTemplate: {
      title: 'Scenario simulation output',
      content: 'Autonomous simulation cycle result'
    }
  }),
  enterpriseAgent('autonomous-research', 'intelligence-evolution-core', 3, ['capability_research', 'gap_detection'], 4_200, 170_000, 11, 'low', {
    toolkits: ['linear'],
    toolSlug: 'LINEAR_CREATE_ISSUE',
    payloadTemplate: {
      title: 'Autonomous research experiment',
      description: 'Generated by enterprise autonomy cycle'
    }
  }),
  enterpriseAgent('goal-objective-engine', 'autonomy-control-layer', 3, ['goal_tracking', 'kpi_evaluation'], 2_800, 130_000, 10, 'low', {
    toolkits: ['notion'],
    toolSlug: 'NOTION_CREATE_PAGE',
    payloadTemplate: {
      title: 'Goal tracking checkpoint',
      content: 'Autonomous goal state update'
    }
  }),
  enterpriseAgent('budget-governor', 'autonomy-control-layer', 2, ['budget_guardrails', 'spend_control'], 2_600, 120_000, 10, 'low', {
    toolkits: ['google_sheets'],
    toolSlug: 'GOOGLESHEETS_UPDATE_ROW',
    payloadTemplate: {
      rowKey: 'budget-governor-cycle',
      values: {
        source: 'autonomous-cycle'
      }
    }
  }),
  enterpriseAgent('human-oversight-console', 'autonomy-control-layer', 1, ['manual_override', 'approval_control'], 0, 120_000, 8, 'low')
];

const previousScoresByScope = new Map<string, Record<string, number>>();

function nowIso(): string {
  return new Date().toISOString();
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function deterministic(seed: string, min: number, max: number): number {
  let sum = 0;
  for (let index = 0; index < seed.length; index += 1) {
    sum += seed.charCodeAt(index) * (index + 1);
  }

  if (max <= min) {
    return min;
  }

  return min + (sum % (max - min + 1));
}

function scopeKey(input: { tenantId: string; workspaceId: string }): string {
  return `${input.tenantId}:${input.workspaceId}`;
}

function hasRequiredToolkits(
  connected: Set<string>,
  required: string[],
  agentId: string,
  scope: {
    tenantId: string;
    workspaceId: string;
  }
): boolean {
  if (required.length === 0) {
    return true;
  }

  const criticalRequired = toolkitsAtOrAboveCriticality({
    agentId,
    toolkits: required,
    minimumLevel: 'high',
    tenantId: scope.tenantId,
    workspaceId: scope.workspaceId
  });
  const requiredForRun = criticalRequired.length > 0 ? criticalRequired : required;
  return requiredForRun.every((toolkit) => connected.has(toolkit));
}

export function listEnterpriseAgentConfigs(): EnterpriseAgentConfig[] {
  return ENTERPRISE_AGENT_CATALOG.map((config) => ({
    ...config,
    capabilities: [...config.capabilities],
    externalAction: config.externalAction
      ? {
          ...config.externalAction,
          toolkits: [...config.externalAction.toolkits],
          payloadTemplate: { ...config.externalAction.payloadTemplate }
        }
      : undefined
  }));
}

export function registerEnterpriseAgents(scope: {
  tenantId: string;
  workspaceId: string;
}): AgentProfile[] {
  const profiles: AgentProfile[] = [];
  for (const config of ENTERPRISE_AGENT_CATALOG) {
    const existing = agentRegistry.get(config.id, scope);
    if (existing) {
      profiles.push(existing);
      continue;
    }

    profiles.push(
      agentRegistry.register({
        id: config.id,
        domain: config.domain,
        autonomyLevel: config.autonomyLevel,
        capabilities: [...config.capabilities],
        maxCostPerRun: config.maxCostPerRun,
        enabled: true,
        tenantId: scope.tenantId,
        workspaceId: scope.workspaceId
      })
    );
  }

  return profiles;
}

async function recordOutcomeBundle(input: {
  tenantId: string;
  workspaceId: string;
  agentId: string;
  objectiveId: string;
  summary: string;
  estimatedCost: number;
  success: boolean;
  kpiDelta: number;
  note: string;
  riskStatus: 'success' | 'warning' | 'failure';
  riskImpact: number;
  relation?: string;
}): Promise<void> {
  const decision = recordDecision({
    objectiveId: input.objectiveId,
    engineId: input.agentId,
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    agentId: input.agentId,
    summary: input.summary,
    estimatedCost: input.estimatedCost
  });

  recordOutcome({
    decisionId: decision.id,
    objectiveId: input.objectiveId,
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    agentId: input.agentId,
    success: input.success,
    kpiDelta: input.kpiDelta,
    note: input.note
  });

  if (input.relation) {
    linkEntities(input.objectiveId, decision.id, input.relation, {
      tenantId: input.tenantId,
      workspaceId: input.workspaceId,
      agentId: input.agentId
    });
  }

  await recordAuditEvent({
    objectiveId: input.objectiveId,
    engineId: input.agentId,
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    agentId: input.agentId,
    action: input.note,
    status: input.riskStatus,
    riskImpact: input.riskImpact
  });
}

export async function runEnterpriseAutonomyCycle(
  input: EnterpriseAutonomyCycleInput
): Promise<EnterpriseAutonomyCycleResult> {
  await initializeObservability({
    serviceName: 'executive-orchestrator'
  });

  const startedAt = nowIso();
  const cycleStartedAtMs = Date.now();
  const scope = {
    tenantId: input.tenantId,
    workspaceId: input.workspaceId
  };
  const cycleSpan = startTelemetrySpan('autonomy.cycle.run', {
    tenantId: scope.tenantId,
    workspaceId: scope.workspaceId,
    agentId: 'executive-orchestrator',
    actionType: 'enterprise_autonomy_cycle',
    executionMode: 'real'
  });

  try {

  registerEnterpriseAgents(scope);
  const connected = new Set<string>(
    input.connectedToolkits ??
      (await connectedToolkitSlugs(scope).catch(() => []))
  );
  const results: EnterpriseAgentAutonomyResult[] = [];
  const toolProvider = createComposioToolProvider();

  for (const config of ENTERPRISE_AGENT_CATALOG) {
    const profile = agentRegistry.get(config.id, scope);
    if (!profile) {
      continue;
    }

    const objectiveId = `${scope.tenantId}:${scope.workspaceId}:${config.id}:${Date.now()}`;
    const goal = createGoal({
      title: `Autonomous cycle objective for ${config.id}`,
      ownerEngineId: config.id,
      tenantId: scope.tenantId,
      workspaceId: scope.workspaceId,
      agentId: config.id,
      comparator: 'gte',
      targetValue: config.goalTarget,
      budgetCeiling: config.monthlyBudget,
      escalationThresholdPct: 0.55
    });

    if (!getBudgetState(config.id, { ...scope, agentId: config.id })) {
      configureBudget({
        engineId: config.id,
        tenantId: scope.tenantId,
        workspaceId: scope.workspaceId,
        agentId: config.id,
        monthlyCeiling: config.monthlyBudget,
        currency: 'INR'
      });
    }

    const requiredToolkits = config.externalAction?.toolkits ?? [];
    const throttleDecision = shouldPauseNonCriticalAgent({
      tenantId: scope.tenantId,
      workspaceId: scope.workspaceId,
      agentId: config.id,
      isCriticalAgent: isAgentCritical(config.id, {
        tenantId: scope.tenantId,
        workspaceId: scope.workspaceId
      })
    });
    if (throttleDecision.paused) {
      markGoalAtRisk(goal.id, {
        tenantId: scope.tenantId,
        workspaceId: scope.workspaceId,
        agentId: config.id
      });

      const updated = recordGoalKpi(goal.id, 0, {
        tenantId: scope.tenantId,
        workspaceId: scope.workspaceId,
        agentId: config.id
      });

      await recordOutcomeBundle({
        tenantId: scope.tenantId,
        workspaceId: scope.workspaceId,
        agentId: config.id,
        objectiveId,
        summary: throttleDecision.reason,
        estimatedCost: 0,
        success: false,
        kpiDelta: 0,
        note: 'observability_auto_throttle_paused',
        riskStatus: 'warning',
        riskImpact: 18,
        relation: 'blocked_decision'
      });

      results.push({
        agentId: config.id,
        objectiveId,
        status: 'blocked',
        reason: throttleDecision.reason,
        spendCommitted: 0,
        goalKpiValue: updated?.currentValue ?? 0,
        requiredToolkits,
        usedExternalAction: false
      });
      continue;
    }

    if (!input.disableExternalActions && requiredToolkits.length > 0) {
      const connectionHealth = await checkCriticalToolkitHealth({
        context: {
          tenantId: scope.tenantId,
          workspaceId: scope.workspaceId,
          objectiveId,
          engineId: config.id
        },
        toolkits: requiredToolkits
      });
      if (connectionHealth.mode === 'paused') {
        const updated = recordGoalKpi(goal.id, 0, {
          tenantId: scope.tenantId,
          workspaceId: scope.workspaceId,
          agentId: config.id
        });

        await recordOutcomeBundle({
          tenantId: scope.tenantId,
          workspaceId: scope.workspaceId,
          agentId: config.id,
          objectiveId,
          summary: `Connection health paused execution: ${connectionHealth.reason}`,
          estimatedCost: 0,
          success: false,
          kpiDelta: 0,
          note: 'connection_health_paused',
          riskStatus: 'failure',
          riskImpact: 21,
          relation: 'blocked_decision'
        });

        results.push({
          agentId: config.id,
          objectiveId,
          status: 'blocked',
          reason: connectionHealth.reason,
          spendCommitted: 0,
          goalKpiValue: updated?.currentValue ?? 0,
          requiredToolkits,
          usedExternalAction: false
        });
        continue;
      }
    }
    if (config.autonomyLevel === 1) {
      const kpiDelta = deterministic(`${objectiveId}:advisory`, 1, 3);
      const updated = recordGoalKpi(goal.id, kpiDelta, {
        tenantId: scope.tenantId,
        workspaceId: scope.workspaceId,
        agentId: config.id
      });

      await recordOutcomeBundle({
        tenantId: scope.tenantId,
        workspaceId: scope.workspaceId,
        agentId: config.id,
        objectiveId,
        summary: 'Advisory-only autonomy level produced recommendation output',
        estimatedCost: 0,
        success: true,
        kpiDelta,
        note: 'advisory_recommendation',
        riskStatus: 'success',
        riskImpact: 2,
        relation: 'advisory_decision'
      });

      results.push({
        agentId: config.id,
        objectiveId,
        status: 'advisory',
        reason: 'Autonomy level 1 generated advisory output',
        spendCommitted: 0,
        goalKpiValue: updated?.currentValue ?? kpiDelta,
        requiredToolkits,
        usedExternalAction: false
      });
      continue;
    }

    const guard = evaluateExecutionGuards({
      agent: profile,
      estimatedCost: config.runCost,
      requiresGoalMutation: false,
      requiresBudgetReallocation: false,
      oversightLocked: false,
      externalActionsRequired:
        Boolean(config.externalAction) && !input.disableExternalActions,
      connectedToolkits: Array.from(connected),
      tokenState: input.tokenState,
      concurrencyState: input.concurrencyState
    });

    if (!guard.allowed) {
      const fallbackExternalMiss =
        Boolean(config.externalAction) &&
        guard.reason.includes('Missing required toolkits');

      if (fallbackExternalMiss) {
        const fallbackPersistence = await resolveBlockedActionWithPersistentFallback({
          context: {
            tenantId: scope.tenantId,
            workspaceId: scope.workspaceId,
            objectiveId,
            engineId: config.id
          },
          actionType: 'external_action_guard',
          toolkitSlug: requiredToolkits[0] ?? 'unknown',
          toolSlug: config.externalAction?.toolSlug ?? 'unknown',
          blockReason: guard.reason,
          blockCode: 'missing_toolkit_guard'
        });
        const fallbackCost = Math.max(0, Math.floor(config.runCost * 0.45));
        const fallbackBudget = checkBudget(config.id, fallbackCost, {
          ...scope,
          agentId: config.id
        });
        if (fallbackBudget.allowed && fallbackCost > 0) {
          commitSpend({
            engineId: config.id,
            tenantId: scope.tenantId,
            workspaceId: scope.workspaceId,
            agentId: config.id,
            amount: fallbackCost,
            objectiveId,
            note: 'Degraded internal execution due to missing toolkit'
          });
        }

        const kpiDelta = deterministic(`${objectiveId}:degraded`, 1, 4);
        const updated = recordGoalKpi(goal.id, kpiDelta, {
          tenantId: scope.tenantId,
          workspaceId: scope.workspaceId,
          agentId: config.id
        });

        await recordOutcomeBundle({
          tenantId: scope.tenantId,
          workspaceId: scope.workspaceId,
          agentId: config.id,
          objectiveId,
          summary: `Ran degraded internal mode due to blocked external action: ${fallbackPersistence.reason}`,
          estimatedCost: fallbackCost,
          success: fallbackPersistence.successful,
          kpiDelta,
          note: 'degraded_internal_mode',
          riskStatus: 'warning',
          riskImpact: 11,
          relation: 'degraded_decision'
        });

        results.push({
          agentId: config.id,
          objectiveId,
          status: 'degraded',
          reason: guard.reason,
          spendCommitted: fallbackBudget.allowed ? fallbackCost : 0,
          goalKpiValue: updated?.currentValue ?? kpiDelta,
          requiredToolkits,
          usedExternalAction: fallbackPersistence.successful
        });
        continue;
      }

      const updated = recordGoalKpi(goal.id, 0, {
        tenantId: scope.tenantId,
        workspaceId: scope.workspaceId,
        agentId: config.id
      });

      await recordOutcomeBundle({
        tenantId: scope.tenantId,
        workspaceId: scope.workspaceId,
        agentId: config.id,
        objectiveId,
        summary: `Execution guard blocked run for ${config.id}`,
        estimatedCost: 0,
        success: false,
        kpiDelta: 0,
        note: 'guard_blocked',
        riskStatus: 'failure',
        riskImpact: 19,
        relation: 'blocked_decision'
      });

      results.push({
        agentId: config.id,
        objectiveId,
        status: 'blocked',
        reason: guard.reason,
        spendCommitted: 0,
        goalKpiValue: updated?.currentValue ?? 0,
        requiredToolkits,
        usedExternalAction: false
      });
      continue;
    }

    const oversight = evaluateOversight({
      engineId: config.id,
      objectiveId,
      action: `autonomous_cycle_${config.id}`,
      estimatedCost: config.runCost,
      riskLevel: config.riskLevel
    });

    if (!oversight.allowed) {
      await recordOutcomeBundle({
        tenantId: scope.tenantId,
        workspaceId: scope.workspaceId,
        agentId: config.id,
        objectiveId,
        summary: 'Oversight gate blocked autonomous execution',
        estimatedCost: 0,
        success: false,
        kpiDelta: 0,
        note: 'oversight_blocked',
        riskStatus: 'failure',
        riskImpact: 17,
        relation: 'blocked_decision'
      });

      results.push({
        agentId: config.id,
        objectiveId,
        status: 'blocked',
        reason: oversight.reason,
        spendCommitted: 0,
        goalKpiValue: 0,
        requiredToolkits,
        usedExternalAction: false
      });
      continue;
    }

    const budgetDecision = checkBudget(config.id, config.runCost, {
      ...scope,
      agentId: config.id
    });
    if (!budgetDecision.allowed) {
      await recordOutcomeBundle({
        tenantId: scope.tenantId,
        workspaceId: scope.workspaceId,
        agentId: config.id,
        objectiveId,
        summary: 'Budget policy blocked autonomous run',
        estimatedCost: 0,
        success: false,
        kpiDelta: 0,
        note: 'budget_blocked',
        riskStatus: 'failure',
        riskImpact: 15,
        relation: 'blocked_decision'
      });

      results.push({
        agentId: config.id,
        objectiveId,
        status: 'blocked',
        reason: budgetDecision.reason,
        spendCommitted: 0,
        goalKpiValue: 0,
        requiredToolkits,
        usedExternalAction: false
      });
      continue;
    }

    let spendCommitted = config.runCost;
    commitSpend({
      engineId: config.id,
      tenantId: scope.tenantId,
      workspaceId: scope.workspaceId,
      agentId: config.id,
      amount: config.runCost,
      objectiveId,
      note: 'Autonomous execution cycle'
    });

    let status: EnterpriseAutonomyStatus = 'executed';
    let reason = 'Agent completed autonomous execution';
    let usedExternalAction = false;
    let kpiDelta = deterministic(`${objectiveId}:base`, 3, 7);

    if (
      !input.disableExternalActions &&
      config.externalAction &&
      hasRequiredToolkits(connected, config.externalAction.toolkits, config.id, scope)
    ) {
      const external = await executeExternalActionStep({
        step: `external:${config.id}`,
        guardInput: {
          agent: profile,
          estimatedCost: config.runCost,
          requiresGoalMutation: false,
          requiresBudgetReallocation: false,
          oversightLocked: false,
          externalActionsRequired: true,
          connectedToolkits: Array.from(connected)
        },
        provider: toolProvider,
        tenantId: scope.tenantId,
        workspaceId: scope.workspaceId,
        toolSlug: config.externalAction.toolSlug,
        arguments: {
          objectiveId,
          agentId: config.id,
          ...config.externalAction.payloadTemplate
        },
        toolkits: config.externalAction.toolkits
      });

      if (external.status === 'executed') {
        usedExternalAction = true;
        kpiDelta = deterministic(`${objectiveId}:external`, 6, 10);
        reason = 'Agent executed autonomous cycle with external actions';
      } else {
        status = 'degraded';
        reason = external.reason;
        kpiDelta = deterministic(`${objectiveId}:external-degraded`, 2, 5);
      }
    } else if (config.externalAction && !input.disableExternalActions) {
      const fallbackPersistence = await resolveBlockedActionWithPersistentFallback({
        context: {
          tenantId: scope.tenantId,
          workspaceId: scope.workspaceId,
          objectiveId,
          engineId: config.id
        },
        actionType: 'external_action_missing_toolkit',
        toolkitSlug: config.externalAction.toolkits[0] ?? 'unknown',
        toolSlug: config.externalAction.toolSlug,
        blockReason: 'External action not executed because required toolkit is not connected',
        blockCode: 'missing_toolkit'
      });
      status = 'degraded';
      reason = fallbackPersistence.reason;
      usedExternalAction = fallbackPersistence.successful;
      kpiDelta = deterministic(`${objectiveId}:missing-toolkit`, 2, 4);
    }

    const updated = recordGoalKpi(goal.id, kpiDelta, {
      tenantId: scope.tenantId,
      workspaceId: scope.workspaceId,
      agentId: config.id
    });

    await recordOutcomeBundle({
      tenantId: scope.tenantId,
      workspaceId: scope.workspaceId,
      agentId: config.id,
      objectiveId,
      summary: reason,
      estimatedCost: spendCommitted,
      success: true,
      kpiDelta,
      note: status === 'degraded' ? 'executed_degraded' : 'executed',
      riskStatus: status === 'degraded' ? 'warning' : 'success',
      riskImpact: status === 'degraded' ? 9 : 4,
      relation: 'execution_decision'
    });

    results.push({
      agentId: config.id,
      objectiveId,
      status,
      reason,
      spendCommitted,
      goalKpiValue: updated?.currentValue ?? kpiDelta,
      requiredToolkits,
      usedExternalAction
    });
  }

  const metrics: EngineMetric[] = results.map((result) => {
    const config = ENTERPRISE_AGENT_CATALOG.find((item) => item.id === result.agentId);
    const target = config?.goalTarget ?? 10;
    const budget = config?.monthlyBudget ?? 100_000;
    const kpiScore = clamp(
      Number(((result.goalKpiValue / Math.max(target, 1)) * 100).toFixed(2)),
      0,
      100
    );
    const reliabilityScore =
      result.status === 'blocked'
        ? 38
        : result.status === 'degraded'
          ? 72
          : result.status === 'advisory'
            ? 80
            : 90;
    const efficiencyPenalty = clamp(
      Number(((result.spendCommitted / Math.max(budget, 1)) * 180).toFixed(2)),
      0,
      48
    );
    const costEfficiencyScore = clamp(100 - efficiencyPenalty, 35, 100);
    const failureRatePct =
      result.status === 'blocked'
        ? 12
        : result.status === 'degraded'
          ? 6
          : result.status === 'advisory'
            ? 2
            : 1;

    return {
      engineId: result.agentId,
      kpiScore,
      reliabilityScore,
      costEfficiencyScore,
      failureRatePct
    };
  });

  const evaluations = evaluateEngines(metrics);
  const previousKey = scopeKey(scope);
  const previousScores = previousScoresByScope.get(previousKey) ?? {};
  const regressions = detectRegressions(evaluations, previousScores, 6);
  const recommendations = generateOptimizationRecommendations(
    evaluations,
    regressions
  );
  previousScoresByScope.set(
    previousKey,
    Object.fromEntries(
      evaluations.map((evaluation) => [evaluation.engineId, evaluation.compositeScore])
    )
  );

  const finishedAt = nowIso();
  const executed = results.filter((result) => result.status === 'executed').length;
  const advisory = results.filter((result) => result.status === 'advisory').length;
  const degraded = results.filter((result) => result.status === 'degraded').length;
  const blocked = results.filter((result) => result.status === 'blocked').length;
  const realExternalActions = results.filter((result) => result.usedExternalAction).length;
  const fallbackExternalActions = input.disableExternalActions
    ? 0
    : results.filter(
        (result) =>
          result.status === 'degraded' &&
          result.requiredToolkits.length > 0 &&
          !result.usedExternalAction
      ).length;
  const totalSpend = Number(
    results.reduce((sum, result) => sum + result.spendCommitted, 0).toFixed(2)
  );

  const cycleResult: EnterpriseAutonomyCycleResult = {
    tenantId: scope.tenantId,
    workspaceId: scope.workspaceId,
    startedAt,
    finishedAt,
    results,
    totals: {
      totalAgents: results.length,
      executed,
      advisory,
      degraded,
      blocked,
      totalSpend,
      connectedToolkits: Array.from(connected),
      realExternalActions,
      fallbackExternalActions
    },
    evaluations,
    regressions,
    recommendations,
    portfolioScore: portfolioScore(evaluations)
  };

  recordCycleExecution({
    tenantId: scope.tenantId,
    workspaceId: scope.workspaceId,
    agentId: 'executive-orchestrator',
    objectiveId: `${scope.tenantId}:${scope.workspaceId}:enterprise_autonomy_cycle`,
    actionType: 'enterprise_autonomy_cycle',
    executionMode: fallbackExternalActions > 0 ? 'fallback' : 'real',
    durationMs: Date.now() - cycleStartedAtMs,
    costSpend: totalSpend,
    realActions: realExternalActions,
    fallbackActions: fallbackExternalActions,
    errors: blocked
  });

  cycleSpan.setStatus({
    code: 1
  });
  return cycleResult;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    cycleSpan.recordException(error instanceof Error ? error : new Error(message));
    cycleSpan.setStatus({
      code: 2,
      message
    });

    recordCycleExecution({
      tenantId: scope.tenantId,
      workspaceId: scope.workspaceId,
      agentId: 'executive-orchestrator',
      objectiveId: `${scope.tenantId}:${scope.workspaceId}:enterprise_autonomy_cycle`,
      actionType: 'enterprise_autonomy_cycle',
      executionMode: 'real',
      durationMs: Date.now() - cycleStartedAtMs,
      costSpend: 0,
      realActions: 0,
      fallbackActions: 0,
      errors: 1
    });
    throw error;
  } finally {
    cycleSpan.end();
  }
}

export function runExecutiveCycle(input: ExecutiveCycleInput): ExecutiveCycleResult {
  const goal = createGoal({
    title: input.title,
    ownerEngineId: input.ownerEngineId,
    comparator: input.comparator,
    targetValue: input.targetValue,
    budgetCeiling: input.budgetCeiling
  });

  if (!getBudgetState(input.ownerEngineId)) {
    configureBudget({
      engineId: input.ownerEngineId,
      monthlyCeiling: input.budgetCeiling,
      currency: 'INR'
    });
  }

  const orchestration = orchestrateObjective({
    objectiveId: goal.id,
    objective: input.title,
    requiredCapability: input.requiredCapability,
    maxBudget: input.budgetCeiling,
    candidates: input.candidateAgents
  });

  if (orchestration.status === 'blocked' || !orchestration.selectedAgentId) {
    const blockedDecision = recordDecision({
      objectiveId: goal.id,
      engineId: 'executive-orchestrator',
      summary: `Routing blocked: ${orchestration.reason}`,
      estimatedCost: 0
    });

    recordOutcome({
      decisionId: blockedDecision.id,
      objectiveId: goal.id,
      success: false,
      kpiDelta: 0,
      note: orchestration.reason
    });

    return {
      objectiveId: goal.id,
      status: 'blocked',
      reason: orchestration.reason,
      spendCommitted: 0,
      resultingKpiValue: goal.currentValue
    };
  }

  const budgetDecision = checkBudget(input.ownerEngineId, orchestration.estimatedCost);
  if (!budgetDecision.allowed) {
    return {
      objectiveId: goal.id,
      status: 'blocked',
      selectedAgentId: orchestration.selectedAgentId,
      reason: budgetDecision.reason,
      spendCommitted: 0,
      resultingKpiValue: goal.currentValue
    };
  }

  const oversightDecision = evaluateOversight({
    engineId: orchestration.selectedAgentId,
    objectiveId: goal.id,
    action: input.title,
    estimatedCost: orchestration.estimatedCost,
    riskLevel: input.riskLevel
  });

  if (!oversightDecision.allowed) {
    return {
      objectiveId: goal.id,
      status: 'blocked',
      selectedAgentId: orchestration.selectedAgentId,
      reason: oversightDecision.reason,
      spendCommitted: 0,
      resultingKpiValue: goal.currentValue
    };
  }

  commitSpend({
    engineId: input.ownerEngineId,
    amount: orchestration.estimatedCost,
    objectiveId: goal.id,
    note: `Routed to ${orchestration.selectedAgentId}`
  });

  const decision = recordDecision({
    objectiveId: goal.id,
    engineId: orchestration.selectedAgentId,
    summary: orchestration.reason,
    estimatedCost: orchestration.estimatedCost
  });

  linkEntities(goal.id, decision.id, 'goal_decision');

  recordOutcome({
    decisionId: decision.id,
    objectiveId: goal.id,
    success: true,
    kpiDelta: input.expectedKpiDelta,
    note: 'Objective routed and executed successfully'
  });

  const evaluatedGoal = recordGoalKpi(goal.id, goal.currentValue + input.expectedKpiDelta);

  return {
    objectiveId: goal.id,
    status: 'completed',
    selectedAgentId: orchestration.selectedAgentId,
    reason: 'Objective executed inside active budget and oversight guardrails',
    spendCommitted: orchestration.estimatedCost,
    resultingKpiValue: evaluatedGoal?.currentValue ?? goal.currentValue
  };
}
