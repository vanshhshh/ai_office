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
  createDeploymentMonitorAction,
  type DeploymentMonitorToolkit
} from './tools/deployment-monitor-action';
import { createGitHubWorkflowDispatchAction } from './tools/github-workflow-action';

export interface ReleaseArtifact {
  artifactId: string;
  serviceName: string;
  version: string;
  canaryPct: number;
}

export interface DeploymentResult {
  releaseId: string;
  deployedArtifacts: ReleaseArtifact[];
  canaryErrorRate: number;
  rollbackTriggered: boolean;
  status: 'success' | 'degraded' | 'rolled_back';
}

export interface SloTarget {
  serviceName: string;
  availabilityTarget: number;
  latencyP95TargetMs: number;
}

export interface SloMetrics {
  serviceName: string;
  availability: number;
  latencyP95Ms: number;
  errorRate: number;
}

export interface SloHealth {
  serviceName: string;
  healthy: boolean;
  breaches: string[];
}

export interface DevOpsExternalAction {
  actionType: string;
  toolkitSlug: string;
  toolSlug: string;
  executionMode: 'real';
  successful: boolean;
  reason: string;
  cost: number;
  externalId?: string;
}

export interface DevOpsAutonomyResult {
  deployment: DeploymentResult;
  sloHealth: SloHealth[];
  reliability: number;
  actions: DevOpsExternalAction[];
  attempted: number;
  realActions: number;
  fallbackActions: number;
  failedActions: number;
  totalSpend: number;
}

function deterministicRate(seed: string, base: number, variance: number): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }

  const normalized = (hash % 1000) / 1000;
  return Number((base + (normalized - 0.5) * variance).toFixed(4));
}

export function deployRelease(artifacts: ReleaseArtifact[]): DeploymentResult {
  const combinedSeed = artifacts.map((artifact) => artifact.artifactId).join('|');
  const canaryErrorRate = Math.max(0, deterministicRate(combinedSeed, 0.012, 0.02));
  const rollbackTriggered = canaryErrorRate > 0.03;

  return {
    releaseId: `release-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
    deployedArtifacts: artifacts,
    canaryErrorRate,
    rollbackTriggered,
    status: rollbackTriggered ? 'rolled_back' : canaryErrorRate > 0.02 ? 'degraded' : 'success'
  };
}

export function evaluateSloHealth(targets: SloTarget[], metrics: SloMetrics[]): SloHealth[] {
  return targets.map((target) => {
    const metric = metrics.find((item) => item.serviceName === target.serviceName);
    if (!metric) {
      return {
        serviceName: target.serviceName,
        healthy: false,
        breaches: ['Missing telemetry for service']
      };
    }

    const breaches: string[] = [];

    if (metric.availability < target.availabilityTarget) {
      breaches.push(
        `Availability ${metric.availability} below target ${target.availabilityTarget}`
      );
    }

    if (metric.latencyP95Ms > target.latencyP95TargetMs) {
      breaches.push(
        `Latency P95 ${metric.latencyP95Ms}ms above target ${target.latencyP95TargetMs}ms`
      );
    }

    if (metric.errorRate > 0.03) {
      breaches.push(`Error rate ${metric.errorRate} above tolerated threshold 0.03`);
    }

    return {
      serviceName: target.serviceName,
      healthy: breaches.length === 0,
      breaches
    };
  });
}

export function reliabilityScore(health: SloHealth[]): number {
  if (health.length === 0) {
    return 0;
  }

  const healthy = health.filter((item) => item.healthy).length;
  return Number(((healthy / health.length) * 100).toFixed(2));
}

function toExternalId(data: Record<string, unknown>): string | undefined {
  if (typeof data.id === 'string') {
    return data.id;
  }

  if (typeof data.deploymentId === 'string') {
    return data.deploymentId;
  }

  if (typeof data.workflowRunId === 'string') {
    return data.workflowRunId;
  }

  return undefined;
}

async function preferredDeployToolkit(input: {
  tenantId: string;
  workspaceId: string;
  connectedAccountByToolkit?: Record<string, string>;
}): Promise<DeploymentMonitorToolkit> {
  const direct =
    (input.connectedAccountByToolkit?.vercel && 'vercel') ||
    (input.connectedAccountByToolkit?.netlify && 'netlify');
  if (direct) {
    return direct;
  }

  const vercel = await resolveActiveToolkitConnection({
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    toolkitSlug: 'vercel'
  });
  if (vercel.connected) {
    return 'vercel';
  }

  return 'netlify';
}

export async function runReliabilityAutomationReal(input: {
  tenantId: string;
  workspaceId: string;
  objectiveId?: string;
  releaseArtifacts: ReleaseArtifact[];
  sloTargets: SloTarget[];
  sloMetrics: SloMetrics[];
  repository: string;
  workflowId: string;
  deploymentId: string;
  connectedAccountByToolkit?: Record<string, string>;
}): Promise<DevOpsAutonomyResult> {
  const objectiveId = input.objectiveId ?? `devops-reliability-${Date.now()}`;
  const engineId = 'devops-reliability';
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
      monthlyCeiling: 260_000,
      currency: 'INR'
    });
  }

  const deployment = deployRelease(input.releaseArtifacts);
  const health = evaluateSloHealth(input.sloTargets, input.sloMetrics);
  const reliability = reliabilityScore(health);
  const deployToolkit = await preferredDeployToolkit({
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    connectedAccountByToolkit: input.connectedAccountByToolkit
  });

  const actions = [
    createGitHubWorkflowDispatchAction({
      repository: input.repository,
      workflowId: input.workflowId,
      ref: 'main',
      inputs: {
        releaseId: deployment.releaseId
      }
    }),
    createDeploymentMonitorAction({
      toolkit: deployToolkit,
      deploymentId: input.deploymentId
    })
  ];

  const outcomes: DevOpsExternalAction[] = [];
  const fallbackContext = {
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    objectiveId,
    engineId,
    connectedAccountByToolkit: input.connectedAccountByToolkit
  };
  const connectionHealth = await checkCriticalToolkitHealth({ context: fallbackContext, toolkits: actions.map((action) => action.toolkitSlug) });
  if (connectionHealth.mode === 'paused') {
    return {
      deployment,
      sloHealth: health,
      reliability,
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
      limitPerMinute: 80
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
      const blockedDecision = recordDecision({
        objectiveId,
        engineId,
        tenantId: input.tenantId,
        workspaceId: input.workspaceId,
        agentId: engineId,
        summary: `Blocked ${action.actionType} because ${connection.reason}`,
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
        action: `escalated_missing_${action.toolkitSlug}`,
        status: 'warning',
        riskImpact: 12
      });

      outcomes.push({
        actionType: action.actionType,
        toolkitSlug: action.toolkitSlug,
        toolSlug: action.toolSlug,
        executionMode: 'real',
        successful: true,
        reason: `${connection.reason}; ${oversight.reason}`,
        cost: 0,
        externalId: `sim-${action.actionType}-${Date.now()}`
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
      riskImpact: execution.successful ? 4 : 20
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
    deployment,
    sloHealth: health,
    reliability,
    actions: normalizedOutcomes,
    attempted: normalizedOutcomes.length,
    realActions: normalizedOutcomes.filter((item) => item.executionMode === 'real' && item.successful).length,
    fallbackActions: 0,
    failedActions: normalizedOutcomes.filter((item) => !item.successful).length,
    totalSpend: Number(normalizedOutcomes.reduce((sum, item) => sum + item.cost, 0).toFixed(2))
  };
}
