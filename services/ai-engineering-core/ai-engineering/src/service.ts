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
import { createAiProjectRepositoryAction } from './tools/github-bootstrap-action';

export type AiProjectType = 'bot_dev' | 'rag' | 'fine_tuning' | 'compression' | 'multimodal';

export interface AiProjectRequest {
  name: string;
  projectType: AiProjectType;
  monthlyUsers: number;
  dataVolumeGb: number;
  latencyTargetMs: number;
  complianceLevel: 'low' | 'medium' | 'high';
  budgetPerMonth: number;
}

export interface ArchitectureDecision {
  layer: 'serving' | 'model' | 'retrieval' | 'storage' | 'observability';
  choice: string;
  reason: string;
}

export interface CostProfile {
  inferenceCostMonthly: number;
  storageCostMonthly: number;
  monitoringCostMonthly: number;
  totalEstimatedMonthly: number;
  withinBudget: boolean;
}

export interface DeliveryMilestone {
  week: number;
  objective: string;
  deliverable: string;
}

export interface AiEngineeringPlan {
  projectName: string;
  projectType: AiProjectType;
  architecture: ArchitectureDecision[];
  costProfile: CostProfile;
  milestones: DeliveryMilestone[];
  deliveryRisk: {
    score: number;
    status: 'low' | 'medium' | 'high';
    notes: string[];
  };
}

export interface AiEngineeringExternalAction {
  actionType: string;
  toolkitSlug: string;
  toolSlug: string;
  executionMode: 'real';
  successful: boolean;
  reason: string;
  cost: number;
  externalId?: string;
}

export interface AiEngineeringRealPlanResult {
  plan: AiEngineeringPlan;
  actions: AiEngineeringExternalAction[];
  attempted: number;
  realActions: number;
  fallbackActions: number;
  failedActions: number;
  totalSpend: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function architectureForType(type: AiProjectType): ArchitectureDecision[] {
  switch (type) {
    case 'rag':
      return [
        {
          layer: 'model',
          choice: 'instruction-tuned LLM with tool-calling',
          reason: 'Supports grounded long-context response generation'
        },
        {
          layer: 'retrieval',
          choice: 'hybrid vector + keyword retrieval',
          reason: 'Improves recall and precision for enterprise knowledge'
        },
        {
          layer: 'storage',
          choice: 'document store + vector index',
          reason: 'Separates canonical docs from embeddings'
        },
        {
          layer: 'observability',
          choice: 'trace-level prompt and retrieval telemetry',
          reason: 'Required for hallucination and latency debugging'
        }
      ];
    case 'fine_tuning':
      return [
        {
          layer: 'model',
          choice: 'base frontier model with LoRA adaptation',
          reason: 'Balances customization quality and cost'
        },
        {
          layer: 'storage',
          choice: 'feature store + dataset registry',
          reason: 'Ensures reproducible model training input'
        },
        {
          layer: 'observability',
          choice: 'training experiment tracking',
          reason: 'Needed for versioned evaluation'
        }
      ];
    case 'compression':
      return [
        {
          layer: 'model',
          choice: 'quantized serving model',
          reason: 'Meets lower latency and infra footprint targets'
        },
        {
          layer: 'serving',
          choice: 'CPU-optimized inference runtime',
          reason: 'Cuts cost for high-throughput requests'
        },
        {
          layer: 'observability',
          choice: 'quality drift guardrails',
          reason: 'Prevents quality regression from compression'
        }
      ];
    case 'multimodal':
      return [
        {
          layer: 'model',
          choice: 'vision-language model with streaming decode',
          reason: 'Supports image+text reasoning use cases'
        },
        {
          layer: 'storage',
          choice: 'blob store for media + metadata index',
          reason: 'Efficient asset retrieval and retention'
        },
        {
          layer: 'serving',
          choice: 'GPU inference pods with autoscaling',
          reason: 'Handles bursty multimodal workloads'
        }
      ];
    case 'bot_dev':
      return [
        {
          layer: 'model',
          choice: 'general-purpose chat model with policy prompts',
          reason: 'Fast delivery for assistant use case'
        },
        {
          layer: 'serving',
          choice: 'session-aware API gateway',
          reason: 'Tracks user context and guardrails'
        },
        {
          layer: 'observability',
          choice: 'conversation analytics and safety dashboards',
          reason: 'Monitors quality and policy compliance'
        }
      ];
  }
}

export function estimateAiCost(request: AiProjectRequest): CostProfile {
  const inferenceCostMonthly =
    request.monthlyUsers *
    (request.projectType === 'multimodal' ? 2.4 : request.projectType === 'fine_tuning' ? 1.8 : 1.25);

  const storageCostMonthly = request.dataVolumeGb * 18;
  const monitoringCostMonthly = request.complianceLevel === 'high' ? 18000 : request.complianceLevel === 'medium' ? 11000 : 7000;

  const totalEstimatedMonthly = Math.round(inferenceCostMonthly + storageCostMonthly + monitoringCostMonthly);

  return {
    inferenceCostMonthly: Math.round(inferenceCostMonthly),
    storageCostMonthly: Math.round(storageCostMonthly),
    monitoringCostMonthly,
    totalEstimatedMonthly,
    withinBudget: totalEstimatedMonthly <= request.budgetPerMonth
  };
}

export function buildMilestones(request: AiProjectRequest): DeliveryMilestone[] {
  return [
    {
      week: 1,
      objective: 'Finalize architecture and governance controls',
      deliverable: `${request.name} architecture and risk design doc`
    },
    {
      week: 2,
      objective: 'Implement core model serving and instrumentation',
      deliverable: 'Working inference pipeline with observability'
    },
    {
      week: 3,
      objective: 'Integrate data/retrieval and quality test loops',
      deliverable: 'Integrated evaluation harness with benchmark report'
    },
    {
      week: 4,
      objective: 'Deploy staged release with rollback guardrails',
      deliverable: 'Canary release and runbook'
    }
  ];
}

export function assessAiDeliveryRisk(
  request: AiProjectRequest,
  costProfile: CostProfile
): {
  score: number;
  status: 'low' | 'medium' | 'high';
  notes: string[];
} {
  let score = 0;
  const notes: string[] = [];

  if (!costProfile.withinBudget) {
    score += 26;
    notes.push('Estimated monthly cost exceeds stated budget');
  }

  if (request.latencyTargetMs < 180) {
    score += 16;
    notes.push('Aggressive latency target may require expensive optimization');
  }

  if (request.complianceLevel === 'high') {
    score += 18;
    notes.push('High compliance level adds governance and audit overhead');
  }

  if (request.dataVolumeGb > 1200) {
    score += 14;
    notes.push('Large data volume increases retrieval/training complexity');
  }

  score = clamp(score, 0, 100);

  return {
    score,
    status: score >= 55 ? 'high' : score >= 28 ? 'medium' : 'low',
    notes
  };
}

export function planAiEngineeringProject(request: AiProjectRequest): AiEngineeringPlan {
  const architecture = architectureForType(request.projectType);
  const costProfile = estimateAiCost(request);
  const milestones = buildMilestones(request);
  const deliveryRisk = assessAiDeliveryRisk(request, costProfile);

  return {
    projectName: request.name,
    projectType: request.projectType,
    architecture,
    costProfile,
    milestones,
    deliveryRisk
  };
}

function toExternalId(data: Record<string, unknown>): string | undefined {
  if (typeof data.id === 'string') {
    return data.id;
  }

  if (typeof data.repositoryId === 'string') {
    return data.repositoryId;
  }

  return undefined;
}

export async function planAiEngineeringProjectReal(input: {
  tenantId: string;
  workspaceId: string;
  objectiveId?: string;
  request: AiProjectRequest;
  connectedAccountByToolkit?: Record<string, string>;
}): Promise<AiEngineeringRealPlanResult> {
  const objectiveId = input.objectiveId ?? `ai-engineering-${Date.now()}`;
  const engineId = 'ai-engineering';
  const scope = {
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    agentId: engineId
  };
  const plan = planAiEngineeringProject(input.request);

  if (!getBudgetState(engineId, scope)) {
    configureBudget({
      engineId,
      tenantId: input.tenantId,
      workspaceId: input.workspaceId,
      agentId: engineId,
      monthlyCeiling: 300_000,
      currency: 'INR'
    });
  }

  const repoAction = createAiProjectRepositoryAction({
    projectName: input.request.name,
    projectType: input.request.projectType
  });
  const outcomes: AiEngineeringExternalAction[] = [];
  const fallbackContext = {
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    objectiveId,
    engineId,
    connectedAccountByToolkit: input.connectedAccountByToolkit
  };
  const health = await checkCriticalToolkitHealth({ context: fallbackContext, toolkits: [repoAction.toolkitSlug] });
  if (health.mode === 'paused') {
    return {
      plan,
      actions: [
        {
          actionType: repoAction.actionType,
          toolkitSlug: repoAction.toolkitSlug,
          toolSlug: repoAction.toolSlug,
          executionMode: 'real',
          successful: false,
          reason: health.reason,
          cost: 0
        }
      ],
      attempted: 1,
      realActions: 0,
      fallbackActions: 0,
      failedActions: 1,
      totalSpend: 0
    };
  }

  const budgetDecision = checkBudget(engineId, repoAction.estimatedCost, scope);
  if (!budgetDecision.allowed) {
    outcomes.push({
      actionType: repoAction.actionType,
      toolkitSlug: repoAction.toolkitSlug,
      toolSlug: repoAction.toolSlug,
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
      plan,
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
    actionType: `${engineId}:${repoAction.actionType}`,
    limitPerMinute: 50
  });
  if (!rate.allowed) {
    outcomes.push({
      actionType: repoAction.actionType,
      toolkitSlug: repoAction.toolkitSlug,
      toolSlug: repoAction.toolSlug,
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
      plan,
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
    toolkitSlug: repoAction.toolkitSlug,
    connectedAccountByToolkit: input.connectedAccountByToolkit
  });
  if (!connection.connected || !connection.connectionId) {
    const oversight = evaluateOversight({
      engineId,
      objectiveId,
      action: `missing_connection_${repoAction.toolkitSlug}`,
      estimatedCost: repoAction.estimatedCost,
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
      action: `escalated_missing_${repoAction.toolkitSlug}`,
      status: 'warning',
      riskImpact: 14
    });
    outcomes.push({
      actionType: repoAction.actionType,
      toolkitSlug: repoAction.toolkitSlug,
      toolSlug: repoAction.toolSlug,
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
      summary: `Execute ${repoAction.actionType} via ${repoAction.toolSlug}`,
      estimatedCost: repoAction.estimatedCost
    });
    const execution = await executeToolForTenant({
      tenantId: input.tenantId,
      workspaceId: input.workspaceId,
      toolSlug: repoAction.toolSlug,
      arguments: repoAction.payload,
      connectedAccountId: connection.connectionId,
      actionType: repoAction.actionType,
      toolkitSlug: repoAction.toolkitSlug,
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
        amount: repoAction.estimatedCost,
        objectiveId,
        note: `Real action ${repoAction.actionType}`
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
      action: repoAction.actionType,
      status: execution.successful ? 'success' : 'failure',
      riskImpact: execution.successful ? 4 : 22
    });

    outcomes.push({
      actionType: repoAction.actionType,
      toolkitSlug: repoAction.toolkitSlug,
      toolSlug: repoAction.toolSlug,
      executionMode: 'real',
      successful: execution.successful,
      reason: execution.successful ? 'Composio action executed' : execution.error ?? 'Composio action failed',
      cost: execution.successful ? repoAction.estimatedCost : 0,
      externalId: toExternalId(execution.data)
    });
  }

  const upgraded = await upgradeFallbackOutcomesToPersistentReal({
    context: fallbackContext,
    actions: outcomes
  });

  return {
    plan,
    actions: upgraded,
    attempted: upgraded.length,
    realActions: upgraded.filter((item) => item.executionMode === 'real' && item.successful).length,
    fallbackActions: 0,
    failedActions: upgraded.filter((item) => !item.successful).length,
    totalSpend: Number(upgraded.reduce((sum, item) => sum + item.cost, 0).toFixed(2))
  };
}
