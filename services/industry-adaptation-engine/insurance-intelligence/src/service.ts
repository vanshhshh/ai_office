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

export interface PolicyApplication {
  applicationId: string;
  applicantAge: number;
  annualIncome: number;
  claimHistoryCount: number;
  requestedCoverage: number;
}

export interface UnderwritingDecision {
  applicationId: string;
  riskScore: number;
  tier: 'low' | 'medium' | 'high';
  approvedCoverage: number;
}

export interface ClaimRequest {
  claimId: string;
  policyId: string;
  claimAmount: number;
  incidentType: string;
  evidenceScore: number;
}

export interface ClaimAssessment {
  claimId: string;
  fraudRisk: number;
  approvedAmount: number;
  status: 'approved' | 'manual_review' | 'rejected';
}

export interface InsuranceExternalAction {
  actionType: string;
  toolkitSlug: string;
  toolSlug: string;
  executionMode: 'real';
  successful: boolean;
  reason: string;
  cost: number;
  externalId?: string;
}

export interface InsuranceIntelligenceRealResult {
  underwriting: UnderwritingDecision[];
  claimAssessments: ClaimAssessment[];
  actions: InsuranceExternalAction[];
  attempted: number;
  realActions: number;
  fallbackActions: number;
  failedActions: number;
  totalSpend: number;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function assessUnderwritingRisk(applications: PolicyApplication[]): UnderwritingDecision[] {
  return applications.map((application) => {
    const ageRisk = application.applicantAge > 60 ? 18 : application.applicantAge < 25 ? 14 : 8;
    const historyRisk = application.claimHistoryCount * 11;
    const coverageRisk = application.requestedCoverage > application.annualIncome * 8 ? 22 : 10;

    const riskScore = clamp(ageRisk + historyRisk + coverageRisk, 0, 100);
    const tier: UnderwritingDecision['tier'] =
      riskScore >= 65 ? 'high' : riskScore >= 38 ? 'medium' : 'low';

    const approvedCoverage =
      tier === 'high'
        ? Math.round(application.requestedCoverage * 0.55)
        : tier === 'medium'
        ? Math.round(application.requestedCoverage * 0.8)
        : application.requestedCoverage;

    return {
      applicationId: application.applicationId,
      riskScore,
      tier,
      approvedCoverage
    };
  });
}

export function processClaims(claims: ClaimRequest[]): ClaimAssessment[] {
  return claims.map((claim) => {
    const fraudRisk = clamp(
      Math.round(100 - claim.evidenceScore * 0.7 + (claim.claimAmount > 500000 ? 20 : 0)),
      0,
      100
    );

    if (fraudRisk >= 75) {
      return {
        claimId: claim.claimId,
        fraudRisk,
        approvedAmount: 0,
        status: 'rejected'
      };
    }

    if (fraudRisk >= 48) {
      return {
        claimId: claim.claimId,
        fraudRisk,
        approvedAmount: Math.round(claim.claimAmount * 0.75),
        status: 'manual_review'
      };
    }

    return {
      claimId: claim.claimId,
      fraudRisk,
      approvedAmount: claim.claimAmount,
      status: 'approved'
    };
  });
}

function toExternalId(data: Record<string, unknown>): string | undefined {
  if (typeof data.id === 'string') {
    return data.id;
  }
  if (typeof data.taskId === 'string') {
    return data.taskId;
  }
  return undefined;
}

export async function runInsuranceIntelligenceReal(input: {
  tenantId: string;
  workspaceId: string;
  objectiveId?: string;
  applications: PolicyApplication[];
  claims: ClaimRequest[];
  connectedAccountByToolkit?: Record<string, string>;
}): Promise<InsuranceIntelligenceRealResult> {
  const objectiveId = input.objectiveId ?? `insurance-intelligence-${Date.now()}`;
  const engineId = 'insurance-intelligence';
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

  const underwriting = assessUnderwritingRisk(input.applications);
  const claimAssessments = processClaims(input.claims);

  const highRiskUnderwriting = underwriting.filter((item) => item.tier === 'high').length;
  const manualClaims = claimAssessments.filter((item) => item.status === 'manual_review').length;

  const action = {
    actionType: 'publish_underwriting_claims_checkpoint',
    toolkitSlug: 'asana',
    toolSlug: 'ASANA_CREATE_TASK',
    estimatedCost: 11,
    payload: {
      title: 'Insurance intelligence checkpoint',
      description: `Applications=${underwriting.length}; HighRisk=${highRiskUnderwriting}; Claims=${claimAssessments.length}; ManualReview=${manualClaims}`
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
      underwriting,
      claimAssessments,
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
      underwriting,
      claimAssessments,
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
      underwriting,
      claimAssessments,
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
      underwriting,
      claimAssessments,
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
    underwriting,
    claimAssessments,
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
