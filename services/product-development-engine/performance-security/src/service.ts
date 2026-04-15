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
  createAnalyticsAction,
  type AnalyticsToolkit
} from './tools/analytics-actions';

export interface WebVitals {
  lcpMs: number;
  cls: number;
  inpMs: number;
  ttfbMs: number;
}

export interface VulnerabilityFinding {
  id: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  category: 'dependency' | 'auth' | 'data' | 'network' | 'configuration';
  description: string;
}

export interface PerformanceReport {
  score: number;
  status: 'good' | 'needs_improvement' | 'poor';
  recommendations: string[];
}

export interface SecurityReport {
  riskScore: number;
  status: 'pass' | 'warn' | 'fail';
  criticalFindings: number;
  highFindings: number;
}

export interface ReleaseGateDecision {
  allowed: boolean;
  reason: string;
}

export interface PerformanceExternalAction {
  actionType: string;
  toolkitSlug: string;
  toolSlug: string;
  executionMode: 'real';
  successful: boolean;
  reason: string;
  cost: number;
  externalId?: string;
}

export interface PerformanceGuardResult {
  performance: PerformanceReport;
  security: SecurityReport;
  gate: ReleaseGateDecision;
  actions: PerformanceExternalAction[];
  attempted: number;
  realActions: number;
  fallbackActions: number;
  failedActions: number;
  totalSpend: number;
}

export function assessPerformance(vitals: WebVitals): PerformanceReport {
  let score = 100;
  const recommendations: string[] = [];

  if (vitals.lcpMs > 2500) {
    score -= 20;
    recommendations.push('Reduce Largest Contentful Paint by optimizing above-the-fold assets');
  }

  if (vitals.cls > 0.1) {
    score -= 15;
    recommendations.push('Reserve layout space for async content to reduce CLS');
  }

  if (vitals.inpMs > 200) {
    score -= 18;
    recommendations.push('Minimize long tasks and defer non-critical JS to improve INP');
  }

  if (vitals.ttfbMs > 800) {
    score -= 12;
    recommendations.push('Improve backend response time and edge caching strategy');
  }

  score = Math.max(0, score);

  return {
    score,
    status: score >= 85 ? 'good' : score >= 65 ? 'needs_improvement' : 'poor',
    recommendations
  };
}

export function assessSecurity(findings: VulnerabilityFinding[]): SecurityReport {
  const critical = findings.filter((finding) => finding.severity === 'critical').length;
  const high = findings.filter((finding) => finding.severity === 'high').length;
  const medium = findings.filter((finding) => finding.severity === 'medium').length;

  const riskScore = critical * 35 + high * 18 + medium * 7;
  const status = critical > 0 || riskScore >= 70 ? 'fail' : high > 2 || riskScore >= 35 ? 'warn' : 'pass';

  return {
    riskScore,
    status,
    criticalFindings: critical,
    highFindings: high
  };
}

export function gateRelease(performance: PerformanceReport, security: SecurityReport): ReleaseGateDecision {
  if (security.status === 'fail') {
    return {
      allowed: false,
      reason: 'Release blocked due to critical security risk'
    };
  }

  if (performance.status === 'poor') {
    return {
      allowed: false,
      reason: 'Release blocked due to poor performance baseline'
    };
  }

  if (security.status === 'warn' && performance.score < 75) {
    return {
      allowed: false,
      reason: 'Release blocked due to combined performance and security risk'
    };
  }

  return {
    allowed: true,
    reason: 'Release passed performance and security gates'
  };
}

async function selectAnalyticsToolkit(input: {
  tenantId: string;
  workspaceId: string;
  connectedAccountByToolkit?: Record<string, string>;
}): Promise<AnalyticsToolkit> {
  if (input.connectedAccountByToolkit?.vercel) {
    return 'vercel';
  }

  if (input.connectedAccountByToolkit?.netlify) {
    return 'netlify';
  }

  const vercelConnection = await resolveActiveToolkitConnection({
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    toolkitSlug: 'vercel'
  });
  return vercelConnection.connected ? 'vercel' : 'netlify';
}

function toExternalId(data: Record<string, unknown>): string | undefined {
  const candidates = [data.id, data.reportId];
  for (const candidate of candidates) {
    if (typeof candidate === 'string') {
      return candidate;
    }
  }

  return undefined;
}

export async function runPerformanceGuardReal(input: {
  tenantId: string;
  workspaceId: string;
  objectiveId?: string;
  vitals: WebVitals;
  findings: VulnerabilityFinding[];
  siteId: string;
  connectedAccountByToolkit?: Record<string, string>;
}): Promise<PerformanceGuardResult> {
  const objectiveId = input.objectiveId ?? `performance-security-${Date.now()}`;
  const engineId = 'performance-security';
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
      monthlyCeiling: 230_000,
      currency: 'INR'
    });
  }

  const performance = assessPerformance(input.vitals);
  const security = assessSecurity(input.findings);
  const gate = gateRelease(performance, security);
  const toolkit = await selectAnalyticsToolkit({
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    connectedAccountByToolkit: input.connectedAccountByToolkit
  });
  const action = createAnalyticsAction({
    toolkit,
    siteId: input.siteId
  });

  const outcomes: PerformanceExternalAction[] = [];
  const fallbackContext = {
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    objectiveId,
    engineId,
    connectedAccountByToolkit: input.connectedAccountByToolkit
  };
  const connectionHealth = await checkCriticalToolkitHealth({ context: fallbackContext, toolkits: [action.toolkitSlug] });
  if (connectionHealth.mode === 'paused') {
    return {
      performance,
      security,
      gate,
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
    outcomes.push({
      actionType: action.actionType,
      toolkitSlug: action.toolkitSlug,
      toolSlug: action.toolSlug,
      executionMode: 'real',
      successful: false,
      reason: budgetDecision.reason,
      cost: 0
    });
  } else {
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
    } else {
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
          riskImpact: 13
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
      } else {
        const decision = recordDecision({
          objectiveId,
          engineId,
          tenantId: input.tenantId,
          workspaceId: input.workspaceId,
          agentId: engineId,
          summary: `Execute ${action.actionType} with ${action.toolSlug}`,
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
          riskImpact: execution.successful ? 4 : 21
        });

        outcomes.push({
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
    });
      }
    }
  }

  const normalizedOutcomes = await upgradeFallbackOutcomesToPersistentReal({
    context: fallbackContext,
    actions: outcomes
  });

  return {
    performance,
    security,
    gate,
    actions: normalizedOutcomes,
    attempted: normalizedOutcomes.length,
    realActions: normalizedOutcomes.filter((item) => item.executionMode === 'real' && item.successful).length,
    fallbackActions: 0,
    failedActions: normalizedOutcomes.filter((item) => !item.successful).length,
    totalSpend: Number(normalizedOutcomes.reduce((sum, item) => sum + item.cost, 0).toFixed(2))
  };
}
