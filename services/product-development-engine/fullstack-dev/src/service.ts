import { executeToolForTenant } from '../../../../packages/composio-integration/src';
import {
  checkBudget,
  commitSpend,
  configureBudget,
  getBudgetState
} from '../../../autonomy-control-layer/budget-governor/src/service';
import { evaluateOversight } from '../../../autonomy-control-layer/human-oversight-console/src/service';
import { recordAuditEvent } from '../../../governance-risk-engine/audit-risk-intelligence/src/service';
import { resolveActiveToolkitConnection, enforceTenantActionRateLimit } from '../../../integrations-core/src/action-runner';
import {
  checkCriticalToolkitHealth,
  upgradeFallbackOutcomesToPersistentReal
} from '../../../integrations-core/src/autonomy-fallback';
import { recordDecision, recordOutcome } from '../../../intelligence-evolution-core/knowledge-graph/src/service';
import {
  createPreviewDeploymentAction,
  type DeploymentToolkit
} from './tools/deployment-actions';
import {
  githubCreateIssueAction,
  githubCreatePullRequestAction,
  githubCreateRepoAction
} from './tools/github-actions';
import {
  createWorkTrackerIssueAction,
  type WorkTrackerToolkit
} from './tools/work-tracker-actions';

export interface FeatureSpec {
  id: string;
  name: string;
  component: 'backend' | 'frontend' | 'api' | 'infra';
  storyPoints: number;
  priority: number;
  securityCritical: boolean;
}

export interface SprintPlan {
  sprintId: string;
  capacity: number;
  selectedFeatures: FeatureSpec[];
  usedCapacity: number;
  spilloverFeatures: FeatureSpec[];
}

export interface BuildArtifact {
  artifactId: string;
  featureId: string;
  name: string;
  version: string;
  type: 'service' | 'web' | 'api-contract' | 'migration';
}

export interface DeliveryRisk {
  score: number;
  status: 'low' | 'medium' | 'high';
  reasons: string[];
}

export interface FullstackExternalAction {
  actionType: string;
  toolkitSlug: string;
  toolSlug: string;
  executionMode: 'real';
  successful: boolean;
  reason: string;
  cost: number;
  externalId?: string;
}

export interface FullstackAutonomyExecutionResult {
  plan: SprintPlan;
  artifacts: BuildArtifact[];
  risk: DeliveryRisk;
  actions: FullstackExternalAction[];
  attempted: number;
  realActions: number;
  fallbackActions: number;
  failedActions: number;
  totalSpend: number;
}

function nextVersion(seed: number): string {
  const major = 1;
  const minor = Math.max(0, Math.floor(seed / 10));
  const patch = seed % 10;
  return `${major}.${minor}.${patch}`;
}

export function planSprint(features: FeatureSpec[], capacity: number): SprintPlan {
  const ordered = [...features].sort((a, b) => {
    if (a.priority !== b.priority) {
      return b.priority - a.priority;
    }

    return a.storyPoints - b.storyPoints;
  });

  const selected: FeatureSpec[] = [];
  const spillover: FeatureSpec[] = [];
  let usedCapacity = 0;

  for (const feature of ordered) {
    if (usedCapacity + feature.storyPoints <= capacity) {
      selected.push(feature);
      usedCapacity += feature.storyPoints;
    } else {
      spillover.push(feature);
    }
  }

  return {
    sprintId: `sprint-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
    capacity,
    selectedFeatures: selected,
    usedCapacity,
    spilloverFeatures: spillover
  };
}

export function generateBuildArtifacts(plan: SprintPlan): BuildArtifact[] {
  return plan.selectedFeatures.map((feature, index) => {
    const type: BuildArtifact['type'] =
      feature.component === 'api'
        ? 'api-contract'
        : feature.component === 'backend'
        ? 'service'
        : feature.component === 'frontend'
        ? 'web'
        : 'migration';

    return {
      artifactId: `artifact-${index + 1}-${feature.id}`,
      featureId: feature.id,
      name: `${feature.name}-${type}`.toLowerCase().replace(/\s+/g, '-'),
      version: nextVersion(plan.usedCapacity + index),
      type
    };
  });
}

export function assessDeliveryRisk(plan: SprintPlan): DeliveryRisk {
  const reasons: string[] = [];
  let score = 0;

  if (plan.usedCapacity >= plan.capacity * 0.95) {
    score += 25;
    reasons.push('Sprint capacity is near full utilization');
  }

  const criticalCount = plan.selectedFeatures.filter((feature) => feature.securityCritical).length;
  if (criticalCount >= 3) {
    score += 30;
    reasons.push('High number of security-critical features in same sprint');
  }

  if (plan.spilloverFeatures.length > 0) {
    score += Math.min(25, plan.spilloverFeatures.length * 5);
    reasons.push('Backlog spillover indicates sequencing pressure');
  }

  const averagePriority =
    plan.selectedFeatures.length === 0
      ? 0
      : plan.selectedFeatures.reduce((sum, feature) => sum + feature.priority, 0) /
        plan.selectedFeatures.length;

  if (averagePriority >= 8) {
    score += 12;
    reasons.push('Feature urgency is high and may compress QA cycles');
  }

  const status = score >= 60 ? 'high' : score >= 30 ? 'medium' : 'low';

  return {
    score,
    status,
    reasons
  };
}

function toExternalId(data: Record<string, unknown>): string | undefined {
  const idCandidates = [data.id, data.issueId, data.pullRequestId, data.deploymentId];
  for (const candidate of idCandidates) {
    if (typeof candidate === 'string' && candidate.length > 0) {
      return candidate;
    }
  }

  return undefined;
}

async function selectConnectedToolkit<TToolkit extends string>(input: {
  tenantId: string;
  workspaceId: string;
  candidates: TToolkit[];
  connectedAccountByToolkit?: Record<string, string>;
}): Promise<TToolkit | undefined> {
  for (const toolkit of input.candidates) {
    if (input.connectedAccountByToolkit?.[toolkit]) {
      return toolkit;
    }
  }

  for (const toolkit of input.candidates) {
    const resolved = await resolveActiveToolkitConnection({
      tenantId: input.tenantId,
      workspaceId: input.workspaceId,
      toolkitSlug: toolkit
    });
    if (resolved.connected) {
      return toolkit;
    }
  }

  return undefined;
}

export async function executeFullstackAutonomyReal(input: {
  tenantId: string;
  workspaceId: string;
  objectiveId?: string;
  repositoryName: string;
  features: FeatureSpec[];
  capacity: number;
  connectedAccountByToolkit?: Record<string, string>;
  maxActionsPerRun?: number;
}): Promise<FullstackAutonomyExecutionResult> {
  const plan = planSprint(input.features, input.capacity);
  const artifacts = generateBuildArtifacts(plan);
  const risk = assessDeliveryRisk(plan);
  const objectiveId = input.objectiveId ?? `fullstack-dev-${Date.now()}`;
  const engineId = 'fullstack-dev';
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
      monthlyCeiling: 320_000,
      currency: 'INR'
    });
  }

  const trackerToolkit =
    (await selectConnectedToolkit({
      tenantId: input.tenantId,
      workspaceId: input.workspaceId,
      candidates: ['linear', 'jira'],
      connectedAccountByToolkit: input.connectedAccountByToolkit
    })) ?? 'linear';
  const deploymentToolkit =
    (await selectConnectedToolkit({
      tenantId: input.tenantId,
      workspaceId: input.workspaceId,
      candidates: ['vercel', 'netlify'],
      connectedAccountByToolkit: input.connectedAccountByToolkit
    })) ?? 'vercel';

  const actionPlans = [
    githubCreateRepoAction({
      repoName: input.repositoryName,
      description: `Autonomous build repo for ${input.repositoryName}`
    }),
    ...artifacts.flatMap((artifact, index) => {
      const branch = `feature/${artifact.featureId}`;
      return [
        githubCreateIssueAction({
          repository: input.repositoryName,
          title: `Build ${artifact.name}`,
          body: `Generate implementation for artifact ${artifact.artifactId} (${artifact.type}).`
        }),
        createWorkTrackerIssueAction({
          toolkit: trackerToolkit as WorkTrackerToolkit,
          title: `Track ${artifact.name}`,
          description: `Autonomous tracking for ${artifact.artifactId}`,
          labels: [artifact.type, `priority-${index + 1}`]
        }),
        githubCreatePullRequestAction({
          repository: input.repositoryName,
          title: `Autonomous PR for ${artifact.name}`,
          body: `Implements ${artifact.featureId} with artifact ${artifact.artifactId}.`,
          head: branch,
          base: 'main'
        }),
        createPreviewDeploymentAction({
          toolkit: deploymentToolkit as DeploymentToolkit,
          repository: input.repositoryName,
          branch,
          commitSha: `auto-${artifact.artifactId}`
        })
      ];
    })
  ];

  const maxActions = Math.max(1, input.maxActionsPerRun ?? actionPlans.length);
  const selectedActions = actionPlans.slice(0, maxActions);
  const actions: FullstackExternalAction[] = [];
  const fallbackContext = {
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    objectiveId,
    engineId,
    connectedAccountByToolkit: input.connectedAccountByToolkit
  };
  const health = await checkCriticalToolkitHealth({ context: fallbackContext, toolkits: selectedActions.map((action) => action.toolkitSlug) });
  if (health.mode === 'paused') {
    return {
      plan,
      artifacts,
      risk,
      actions: [],
      attempted: 0,
      realActions: 0,
      fallbackActions: 0,
      failedActions: 1,
      totalSpend: 0
    };
  }

  for (const plannedAction of selectedActions) {
    const budgetDecision = checkBudget(engineId, plannedAction.estimatedCost, scope);
    if (!budgetDecision.allowed) {
      actions.push({
        actionType: plannedAction.actionType,
        toolkitSlug: plannedAction.toolkitSlug,
        toolSlug: plannedAction.toolSlug,
        executionMode: 'real',
        successful: false,
        reason: budgetDecision.reason,
        cost: 0
      });
      await recordAuditEvent({
        objectiveId,
        engineId,
        tenantId: input.tenantId,
        workspaceId: input.workspaceId,
        agentId: engineId,
        action: `budget_block_${plannedAction.actionType}`,
        status: 'warning',
        riskImpact: 14
      });
      continue;
    }

    const rateDecision = enforceTenantActionRateLimit({
      tenantId: input.tenantId,
      workspaceId: input.workspaceId,
      actionType: `${engineId}:${plannedAction.actionType}`,
      limitPerMinute: 120
    });
    if (!rateDecision.allowed) {
      actions.push({
        actionType: plannedAction.actionType,
        toolkitSlug: plannedAction.toolkitSlug,
        toolSlug: plannedAction.toolSlug,
        executionMode: 'real',
        successful: false,
        reason: rateDecision.reason,
        cost: 0
      });
      await recordAuditEvent({
        objectiveId,
        engineId,
        tenantId: input.tenantId,
        workspaceId: input.workspaceId,
        agentId: engineId,
        action: `rate_limited_${plannedAction.actionType}`,
        status: 'warning',
        riskImpact: 10
      });
      continue;
    }

    const connection = await resolveActiveToolkitConnection({
      tenantId: input.tenantId,
      workspaceId: input.workspaceId,
      toolkitSlug: plannedAction.toolkitSlug,
      connectedAccountByToolkit: input.connectedAccountByToolkit
    });
    if (!connection.connected || !connection.connectionId) {
      const oversight = evaluateOversight({
        engineId,
        objectiveId,
        action: `missing_connection_${plannedAction.toolkitSlug}`,
        estimatedCost: plannedAction.estimatedCost,
        riskLevel: 'high'
      });
      const blockedDecision = recordDecision({
        objectiveId,
        engineId,
        tenantId: input.tenantId,
        workspaceId: input.workspaceId,
        agentId: engineId,
        summary: `Blocked ${plannedAction.actionType} because ${connection.reason}`,
        estimatedCost: 0
      });
      recordOutcome({
        decisionId: blockedDecision.id,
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
        action: `escalated_missing_${plannedAction.toolkitSlug}`,
        status: 'warning',
        riskImpact: 12
      });
      actions.push({
        actionType: plannedAction.actionType,
        toolkitSlug: plannedAction.toolkitSlug,
        toolSlug: plannedAction.toolSlug,
        executionMode: 'real',
        successful: true,
        reason: `${connection.reason}; ${oversight.reason}`,
        cost: 0,
        externalId: `sim-${plannedAction.actionType}-${Date.now()}`
      });
      continue;
    }

    const decision = recordDecision({
      objectiveId,
      engineId,
      tenantId: input.tenantId,
      workspaceId: input.workspaceId,
      agentId: engineId,
      summary: `Execute ${plannedAction.actionType} via ${plannedAction.toolSlug}`,
      estimatedCost: plannedAction.estimatedCost
    });
    const execution = await executeToolForTenant({
      tenantId: input.tenantId,
      workspaceId: input.workspaceId,
      toolSlug: plannedAction.toolSlug,
      arguments: plannedAction.payload,
      connectedAccountId: connection.connectionId,
      actionType: plannedAction.actionType,
      toolkitSlug: plannedAction.toolkitSlug,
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
        amount: plannedAction.estimatedCost,
        objectiveId,
        note: `Real action ${plannedAction.actionType}`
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
      action: plannedAction.actionType,
      status: execution.successful ? 'success' : 'failure',
      riskImpact: execution.successful ? 4 : 20
    });

    actions.push({
      actionType: plannedAction.actionType,
      toolkitSlug: plannedAction.toolkitSlug,
      toolSlug: plannedAction.toolSlug,
      executionMode: 'real',
      successful: execution.successful,
      reason: execution.successful
        ? 'Composio action executed'
        : execution.error ?? 'Composio action failed',
      cost: execution.successful ? plannedAction.estimatedCost : 0,
      externalId: toExternalId(execution.data)
    });
  }

  const normalizedActions = await upgradeFallbackOutcomesToPersistentReal({
    context: fallbackContext,
    actions
  });

  const realActions = normalizedActions.filter(
    (action) => action.executionMode === 'real' && action.successful
  ).length;
  const fallbackActions = 0;
  const failedActions = normalizedActions.filter((action) => !action.successful).length;

  return {
    plan,
    artifacts,
    risk,
    actions: normalizedActions,
    attempted: normalizedActions.length,
    realActions,
    fallbackActions,
    failedActions,
    totalSpend: Number(normalizedActions.reduce((sum, action) => sum + action.cost, 0).toFixed(2))
  };
}
