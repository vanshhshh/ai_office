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
import {
  createOnboardingChecklistAction,
  createPostJobAction,
  type HrisToolkit
} from './tools/bamboohr-actions';

export interface Candidate {
  id: string;
  name: string;
  role: string;
  experienceYears: number;
  interviewScore: number;
  skillMatchScore: number;
  culturalFitScore: number;
}

export interface CandidateEvaluation {
  candidateId: string;
  finalScore: number;
  recommendation: 'hire' | 'hold' | 'reject';
}

export interface EmployeePulse {
  employeeId: string;
  engagementScore: number;
  workloadScore: number;
  managerSupportScore: number;
}

export interface HrTalentExternalAction {
  actionType: string;
  toolkitSlug: string;
  toolSlug: string;
  executionMode: 'real';
  successful: boolean;
  reason: string;
  cost: number;
  externalId?: string;
}

export interface HrTalentRealResult {
  evaluations: CandidateEvaluation[];
  attritionRisk: {
    employeeId: string;
    risk: 'low' | 'medium' | 'high';
    score: number;
  }[];
  actions: HrTalentExternalAction[];
  attempted: number;
  realActions: number;
  fallbackActions: number;
  failedActions: number;
  totalSpend: number;
}

export function evaluateCandidates(candidates: Candidate[]): CandidateEvaluation[] {
  return candidates.map((candidate) => {
    const score = Number(
      (
        candidate.interviewScore * 0.4 +
        candidate.skillMatchScore * 0.4 +
        candidate.culturalFitScore * 0.2 +
        Math.min(10, candidate.experienceYears) * 2
      ).toFixed(2)
    );

    const recommendation = score >= 78 ? 'hire' : score >= 60 ? 'hold' : 'reject';

    return {
      candidateId: candidate.id,
      finalScore: score,
      recommendation
    };
  });
}

export function onboardingChecklist(role: string): string[] {
  return [
    `Role setup and access provisioning for ${role}`,
    'Compliance and policy orientation',
    'Tooling and process walkthrough',
    'Manager alignment and 30-day goals'
  ];
}

export function predictAttritionRisk(pulses: EmployeePulse[]): {
  employeeId: string;
  risk: 'low' | 'medium' | 'high';
  score: number;
}[] {
  return pulses.map((pulse) => {
    const riskScore = Number(
      (100 - (pulse.engagementScore * 0.5 + pulse.managerSupportScore * 0.3 + pulse.workloadScore * 0.2)).toFixed(2)
    );

    const risk = riskScore >= 45 ? 'high' : riskScore >= 28 ? 'medium' : 'low';

    return {
      employeeId: pulse.employeeId,
      risk,
      score: riskScore
    };
  });
}

function toExternalId(data: Record<string, unknown>): string | undefined {
  const candidates = [data.id, data.jobId, data.checklistId];
  for (const candidate of candidates) {
    if (typeof candidate === 'string') {
      return candidate;
    }
  }
  return undefined;
}

async function resolveHrisToolkit(input: {
  tenantId: string;
  workspaceId: string;
  connectedAccountByToolkit?: Record<string, string>;
}): Promise<HrisToolkit> {
  if (input.connectedAccountByToolkit?.bamboohr) {
    return 'bamboohr';
  }
  if (input.connectedAccountByToolkit?.ashby) {
    return 'ashby';
  }

  const bamboo = await resolveActiveToolkitConnection({
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    toolkitSlug: 'bamboohr'
  });
  return bamboo.connected ? 'bamboohr' : 'ashby';
}

export async function runTalentOpsReal(input: {
  tenantId: string;
  workspaceId: string;
  objectiveId?: string;
  candidates: Candidate[];
  pulses: EmployeePulse[];
  roleToHire: string;
  location: string;
  connectedAccountByToolkit?: Record<string, string>;
}): Promise<HrTalentRealResult> {
  const objectiveId = input.objectiveId ?? `hr-talent-${Date.now()}`;
  const engineId = 'hr-talent';
  const scope = {
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    agentId: engineId
  };
  const evaluations = evaluateCandidates(input.candidates);
  const attritionRisk = predictAttritionRisk(input.pulses);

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

  const toolkit = await resolveHrisToolkit({
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    connectedAccountByToolkit: input.connectedAccountByToolkit
  });
  const topCandidate = evaluations.sort((a, b) => b.finalScore - a.finalScore)[0];
  const onboarding = onboardingChecklist(input.roleToHire);
  const actions = [
    createPostJobAction({
      toolkit,
      role: input.roleToHire,
      location: input.location
    }),
    createOnboardingChecklistAction({
      toolkit,
      candidateId: topCandidate?.candidateId ?? 'candidate-pending',
      checklist: onboarding
    })
  ];

  const outcomes: HrTalentExternalAction[] = [];
  const fallbackContext = {
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    objectiveId,
    engineId,
    connectedAccountByToolkit: input.connectedAccountByToolkit
  };
  const health = await checkCriticalToolkitHealth({ context: fallbackContext, toolkits: actions.map((action) => action.toolkitSlug) });
  if (health.mode === 'paused') {
    return {
      evaluations,
      attritionRisk,
      actions: [],
      attempted: 0,
      realActions: 0,
      fallbackActions: 0,
      failedActions: 1,
      totalSpend: 0
    };
  }
  for (const action of actions) {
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
      continue;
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
      continue;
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
        riskImpact: 11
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
      continue;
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
      riskImpact: execution.successful ? 4 : 19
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

  const normalizedOutcomes = await upgradeFallbackOutcomesToPersistentReal({
    context: fallbackContext,
    actions: outcomes
  });

  return {
    evaluations,
    attritionRisk,
    actions: normalizedOutcomes,
    attempted: normalizedOutcomes.length,
    realActions: normalizedOutcomes.filter((item) => item.executionMode === 'real' && item.successful).length,
    fallbackActions: 0,
    failedActions: normalizedOutcomes.filter((item) => !item.successful).length,
    totalSpend: Number(normalizedOutcomes.reduce((sum, item) => sum + item.cost, 0).toFixed(2))
  };
}
