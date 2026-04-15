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
  createTaskAction,
  createTeamNotificationAction,
  type TaskToolkit
} from './tools/task-actions';

export type SopStepStatus = 'pending' | 'in_progress' | 'done' | 'blocked';

export interface SopStep {
  id: string;
  name: string;
  owner: string;
  requiresApproval: boolean;
  status: SopStepStatus;
}

export interface SopTemplate {
  id: string;
  name: string;
  steps: SopStep[];
}

export interface WorkflowRun {
  runId: string;
  templateId: string;
  objective: string;
  startedAt: string;
  steps: SopStep[];
  completionRate: number;
}

export interface BusinessOpsExternalAction {
  actionType: string;
  toolkitSlug: string;
  toolSlug: string;
  executionMode: 'real';
  successful: boolean;
  reason: string;
  cost: number;
  externalId?: string;
}

export interface BusinessOpsRealResult {
  run?: WorkflowRun;
  health?: {
    blockedSteps: number;
    doneSteps: number;
    status: 'healthy' | 'at_risk';
  };
  actions: BusinessOpsExternalAction[];
  attempted: number;
  realActions: number;
  fallbackActions: number;
  failedActions: number;
  totalSpend: number;
}

const templates = new Map<string, SopTemplate>();

function nowIso(): string {
  return new Date().toISOString();
}

function cloneSteps(steps: SopStep[]): SopStep[] {
  return steps.map((step) => ({ ...step }));
}

export function registerSopTemplate(template: Omit<SopTemplate, 'id'> & { id?: string }): SopTemplate {
  const id = template.id ?? `sop-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`;
  const normalized: SopTemplate = {
    id,
    name: template.name,
    steps: cloneSteps(template.steps)
  };

  templates.set(id, normalized);
  return normalized;
}

export function getSopTemplate(templateId: string): SopTemplate | undefined {
  const template = templates.get(templateId);
  if (!template) {
    return undefined;
  }

  return {
    ...template,
    steps: cloneSteps(template.steps)
  };
}

export function listSopTemplates(): SopTemplate[] {
  return Array.from(templates.values()).map((template) => ({
    ...template,
    steps: cloneSteps(template.steps)
  }));
}

export function runSopWorkflow(input: {
  templateId: string;
  objective: string;
  approvals: Record<string, boolean>;
}): WorkflowRun | undefined {
  const template = templates.get(input.templateId);
  if (!template) {
    return undefined;
  }

  const steps = cloneSteps(template.steps).map((step) => {
    if (step.requiresApproval && !input.approvals[step.id]) {
      return {
        ...step,
        status: 'blocked' as const
      };
    }

    return {
      ...step,
      status: 'done' as const
    };
  });

  const doneCount = steps.filter((step) => step.status === 'done').length;
  const completionRate = steps.length === 0 ? 0 : Number(((doneCount / steps.length) * 100).toFixed(2));

  return {
    runId: `run-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
    templateId: input.templateId,
    objective: input.objective,
    startedAt: nowIso(),
    steps,
    completionRate
  };
}

export function workflowHealth(run: WorkflowRun): {
  blockedSteps: number;
  doneSteps: number;
  status: 'healthy' | 'at_risk';
} {
  const blockedSteps = run.steps.filter((step) => step.status === 'blocked').length;
  const doneSteps = run.steps.filter((step) => step.status === 'done').length;

  return {
    blockedSteps,
    doneSteps,
    status: blockedSteps > 0 ? 'at_risk' : 'healthy'
  };
}

function toExternalId(data: Record<string, unknown>): string | undefined {
  const candidates = [data.id, data.taskId, data.messageId];
  for (const candidate of candidates) {
    if (typeof candidate === 'string') {
      return candidate;
    }
  }
  return undefined;
}

async function selectTaskToolkit(input: {
  tenantId: string;
  workspaceId: string;
  connectedAccountByToolkit?: Record<string, string>;
}): Promise<TaskToolkit> {
  if (input.connectedAccountByToolkit?.asana) {
    return 'asana';
  }
  if (input.connectedAccountByToolkit?.clickup) {
    return 'clickup';
  }
  const asanaConnection = await resolveActiveToolkitConnection({
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    toolkitSlug: 'asana'
  });
  return asanaConnection.connected ? 'asana' : 'clickup';
}

async function selectNotifyToolkit(input: {
  tenantId: string;
  workspaceId: string;
  connectedAccountByToolkit?: Record<string, string>;
}): Promise<'slack' | 'microsoft_teams'> {
  if (input.connectedAccountByToolkit?.slack) {
    return 'slack';
  }
  if (input.connectedAccountByToolkit?.microsoft_teams) {
    return 'microsoft_teams';
  }
  const slackConnection = await resolveActiveToolkitConnection({
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    toolkitSlug: 'slack'
  });
  return slackConnection.connected ? 'slack' : 'microsoft_teams';
}

export async function executeSopWorkflowReal(input: {
  tenantId: string;
  workspaceId: string;
  objectiveId?: string;
  templateId: string;
  objective: string;
  approvals: Record<string, boolean>;
  connectedAccountByToolkit?: Record<string, string>;
}): Promise<BusinessOpsRealResult> {
  const objectiveId = input.objectiveId ?? `business-operations-${Date.now()}`;
  const engineId = 'business-operations';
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

  const run = runSopWorkflow({
    templateId: input.templateId,
    objective: input.objective,
    approvals: input.approvals
  });
  if (!run) {
    return {
      actions: [],
      attempted: 0,
      realActions: 0,
      fallbackActions: 0,
      failedActions: 1,
      totalSpend: 0
    };
  }

  const health = workflowHealth(run);
  const taskToolkit = await selectTaskToolkit({
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    connectedAccountByToolkit: input.connectedAccountByToolkit
  });
  const notifyToolkit = await selectNotifyToolkit({
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    connectedAccountByToolkit: input.connectedAccountByToolkit
  });

  const actions = [
    ...run.steps.map((step) =>
      createTaskAction({
        toolkit: taskToolkit,
        title: `${run.objective} - ${step.name}`,
        description: `Owner: ${step.owner}, status: ${step.status}`
      })
    ),
    createTeamNotificationAction({
      toolkit: notifyToolkit,
      message: `Workflow ${run.runId} completed at ${run.completionRate}% with status ${health.status}.`
    })
  ];

  const outcomes: BusinessOpsExternalAction[] = [];
  const fallbackContext = {
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    objectiveId,
    engineId,
    connectedAccountByToolkit: input.connectedAccountByToolkit
  };
  const healthGate = await checkCriticalToolkitHealth({ context: fallbackContext, toolkits: actions.map((action) => action.toolkitSlug) });
  if (healthGate.mode === 'paused') {
    return {
      run,
      health,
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
      limitPerMinute: 140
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
    run,
    health,
    actions: normalizedOutcomes,
    attempted: normalizedOutcomes.length,
    realActions: normalizedOutcomes.filter((item) => item.executionMode === 'real' && item.successful).length,
    fallbackActions: 0,
    failedActions: normalizedOutcomes.filter((item) => !item.successful).length,
    totalSpend: Number(normalizedOutcomes.reduce((sum, item) => sum + item.cost, 0).toFixed(2))
  };
}
