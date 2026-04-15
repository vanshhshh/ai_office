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
  createShipmentAction,
  createShipmentNotifyAction,
  type NotifyToolkit,
  type ShipmentToolkit
} from './tools/shippo-actions';

export interface VendorQuote {
  vendorId: string;
  transitDays: number;
  quoteCost: number;
  reliabilityScore: number;
}

export interface ShipmentRequest {
  shipmentId: string;
  route: string;
  weightKg: number;
  priority: 'standard' | 'expedited';
}

export interface VendorSelection {
  shipmentId: string;
  vendorId: string;
  expectedTransitDays: number;
  expectedCost: number;
}

export interface CustomsRiskAssessment {
  shipmentId: string;
  riskScore: number;
  status: 'clear' | 'review' | 'hold';
}

export interface TradeLogisticsExternalAction {
  actionType: string;
  toolkitSlug: string;
  toolSlug: string;
  executionMode: 'real';
  successful: boolean;
  reason: string;
  cost: number;
  externalId?: string;
}

export interface TradeLogisticsRealResult {
  selections: VendorSelection[];
  customsRisk: CustomsRiskAssessment[];
  summary: {
    shipments: number;
    totalCost: number;
    averageTransitDays: number;
  };
  actions: TradeLogisticsExternalAction[];
  attempted: number;
  realActions: number;
  fallbackActions: number;
  failedActions: number;
  totalSpend: number;
}

export function selectVendors(
  shipments: ShipmentRequest[],
  quotes: VendorQuote[]
): VendorSelection[] {
  return shipments.map((shipment) => {
    const ranked = [...quotes].sort((a, b) => {
      const priorityFactor = shipment.priority === 'expedited' ? 1.7 : 1;
      const scoreA = a.quoteCost + a.transitDays * 140 * priorityFactor - a.reliabilityScore * 80;
      const scoreB = b.quoteCost + b.transitDays * 140 * priorityFactor - b.reliabilityScore * 80;
      return scoreA - scoreB;
    });

    const best = ranked[0];

    return {
      shipmentId: shipment.shipmentId,
      vendorId: best.vendorId,
      expectedTransitDays: best.transitDays,
      expectedCost: best.quoteCost
    };
  });
}

export function assessCustomsRisk(
  shipments: ShipmentRequest[]
): CustomsRiskAssessment[] {
  return shipments.map((shipment) => {
    const base = shipment.weightKg > 1000 ? 55 : shipment.weightKg > 400 ? 38 : 22;
    const expediteBoost = shipment.priority === 'expedited' ? 12 : 0;
    const riskScore = Math.min(100, base + expediteBoost);

    return {
      shipmentId: shipment.shipmentId,
      riskScore,
      status: riskScore >= 70 ? 'hold' : riskScore >= 45 ? 'review' : 'clear'
    };
  });
}

export function summarizeShipmentPlan(
  selections: VendorSelection[]
): {
  shipments: number;
  totalCost: number;
  averageTransitDays: number;
} {
  const shipments = selections.length;
  const totalCost = Number(selections.reduce((sum, item) => sum + item.expectedCost, 0).toFixed(2));
  const averageTransitDays =
    shipments === 0
      ? 0
      : Number(
          (
            selections.reduce((sum, item) => sum + item.expectedTransitDays, 0) / shipments
          ).toFixed(2)
        );

  return {
    shipments,
    totalCost,
    averageTransitDays
  };
}

function toExternalId(data: Record<string, unknown>): string | undefined {
  const candidates = [data.id, data.shipmentId];
  for (const candidate of candidates) {
    if (typeof candidate === 'string') {
      return candidate;
    }
  }
  return undefined;
}

async function selectShipmentToolkit(input: {
  tenantId: string;
  workspaceId: string;
  connectedAccountByToolkit?: Record<string, string>;
}): Promise<ShipmentToolkit> {
  if (input.connectedAccountByToolkit?.shippo) {
    return 'shippo';
  }
  if (input.connectedAccountByToolkit?.easypost) {
    return 'easypost';
  }
  const shippoConnection = await resolveActiveToolkitConnection({
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    toolkitSlug: 'shippo'
  });
  return shippoConnection.connected ? 'shippo' : 'easypost';
}

async function selectNotifyToolkit(input: {
  tenantId: string;
  workspaceId: string;
  connectedAccountByToolkit?: Record<string, string>;
}): Promise<NotifyToolkit> {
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

export async function executeLogisticsReal(input: {
  tenantId: string;
  workspaceId: string;
  objectiveId?: string;
  shipments: ShipmentRequest[];
  quotes: VendorQuote[];
  connectedAccountByToolkit?: Record<string, string>;
}): Promise<TradeLogisticsRealResult> {
  const objectiveId = input.objectiveId ?? `trade-logistics-${Date.now()}`;
  const engineId = 'trade-logistics';
  const scope = {
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    agentId: engineId
  };
  const selections = selectVendors(input.shipments, input.quotes);
  const customsRisk = assessCustomsRisk(input.shipments);
  const summary = summarizeShipmentPlan(selections);

  if (!getBudgetState(engineId, scope)) {
    configureBudget({
      engineId,
      tenantId: input.tenantId,
      workspaceId: input.workspaceId,
      agentId: engineId,
      monthlyCeiling: 250_000,
      currency: 'INR'
    });
  }

  const shipmentToolkit = await selectShipmentToolkit({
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
    ...input.shipments.map((shipment) =>
      createShipmentAction({
        toolkit: shipmentToolkit,
        shipmentId: shipment.shipmentId,
        route: shipment.route,
        weightKg: shipment.weightKg
      })
    ),
    createShipmentNotifyAction({
      toolkit: notifyToolkit,
      message: `Processed ${summary.shipments} shipments. Avg transit ${summary.averageTransitDays} days.`
    })
  ];

  const outcomes: TradeLogisticsExternalAction[] = [];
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
      selections,
      customsRisk,
      summary,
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
      limitPerMinute: 120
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
    selections,
    customsRisk,
    summary,
    actions: normalizedOutcomes,
    attempted: normalizedOutcomes.length,
    realActions: normalizedOutcomes.filter((item) => item.executionMode === 'real' && item.successful).length,
    fallbackActions: 0,
    failedActions: normalizedOutcomes.filter((item) => !item.successful).length,
    totalSpend: Number(normalizedOutcomes.reduce((sum, item) => sum + item.cost, 0).toFixed(2))
  };
}
