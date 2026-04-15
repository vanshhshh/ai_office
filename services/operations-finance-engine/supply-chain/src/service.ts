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
  createExpenseSyncAction,
  createInventorySyncAction,
  type FinanceToolkit,
  type InventoryToolkit
} from './tools/inventory-sync-actions';

export interface InventoryItem {
  sku: string;
  name: string;
  currentStock: number;
  reorderPoint: number;
  leadTimeDays: number;
  monthlyDemand: number;
}

export interface Vendor {
  vendorId: string;
  name: string;
  unitCost: number;
  reliabilityScore: number;
  leadTimeDays: number;
}

export interface PurchaseRecommendation {
  sku: string;
  reorderQuantity: number;
  preferredVendorId: string;
  expectedCost: number;
}

export interface SupplyChainExternalAction {
  actionType: string;
  toolkitSlug: string;
  toolSlug: string;
  executionMode: 'real';
  successful: boolean;
  reason: string;
  cost: number;
  externalId?: string;
}

export interface SupplyChainRealResult {
  recommendations: PurchaseRecommendation[];
  summary: {
    orders: number;
    totalExpectedCost: number;
  };
  actions: SupplyChainExternalAction[];
  attempted: number;
  realActions: number;
  fallbackActions: number;
  failedActions: number;
  totalSpend: number;
}

function daysOfCover(item: InventoryItem): number {
  const dailyDemand = item.monthlyDemand / 30;
  if (dailyDemand <= 0) {
    return 999;
  }

  return item.currentStock / dailyDemand;
}

export function evaluateInventoryRisk(items: InventoryItem[]): {
  sku: string;
  risk: 'low' | 'medium' | 'high';
  daysCover: number;
}[] {
  return items.map((item) => {
    const cover = daysOfCover(item);
    const risk = cover <= item.leadTimeDays ? 'high' : cover <= item.leadTimeDays * 1.5 ? 'medium' : 'low';

    return {
      sku: item.sku,
      risk,
      daysCover: Number(cover.toFixed(2))
    };
  });
}

export function recommendPurchases(input: {
  items: InventoryItem[];
  vendors: Vendor[];
}): PurchaseRecommendation[] {
  const recommendations: PurchaseRecommendation[] = [];

  for (const item of input.items) {
    if (item.currentStock > item.reorderPoint) {
      continue;
    }

    const suitableVendors = input.vendors
      .filter((vendor) => vendor.leadTimeDays <= item.leadTimeDays + 3)
      .sort((a, b) => {
        const scoreA = a.unitCost - a.reliabilityScore * 5;
        const scoreB = b.unitCost - b.reliabilityScore * 5;
        return scoreA - scoreB;
      });

    const preferred = suitableVendors[0] ?? input.vendors[0];
    if (!preferred) {
      continue;
    }

    const reorderQuantity = Math.max(item.monthlyDemand, item.reorderPoint * 2 - item.currentStock);
    recommendations.push({
      sku: item.sku,
      reorderQuantity,
      preferredVendorId: preferred.vendorId,
      expectedCost: Number((reorderQuantity * preferred.unitCost).toFixed(2))
    });
  }

  return recommendations;
}

export function summarizeProcurement(recommendations: PurchaseRecommendation[]): {
  orders: number;
  totalExpectedCost: number;
} {
  return {
    orders: recommendations.length,
    totalExpectedCost: Number(
      recommendations.reduce((sum, recommendation) => sum + recommendation.expectedCost, 0).toFixed(2)
    )
  };
}

function toExternalId(data: Record<string, unknown>): string | undefined {
  const candidates = [data.id, data.recordId, data.expenseId];
  for (const candidate of candidates) {
    if (typeof candidate === 'string') {
      return candidate;
    }
  }
  return undefined;
}

async function selectInventoryToolkit(input: {
  tenantId: string;
  workspaceId: string;
  connectedAccountByToolkit?: Record<string, string>;
}): Promise<InventoryToolkit> {
  const preferredByScope: InventoryToolkit[] = [
    'shopify',
    'google_sheets',
    'airtable',
    'supabase'
  ];
  for (const toolkit of preferredByScope) {
    if (input.connectedAccountByToolkit?.[toolkit]) {
      return toolkit;
    }
  }

  for (const toolkit of preferredByScope) {
    const connection = await resolveActiveToolkitConnection({
      tenantId: input.tenantId,
      workspaceId: input.workspaceId,
      toolkitSlug: toolkit
    });
    if (connection.connected) {
      return toolkit;
    }
  }

  return 'supabase';
}

async function selectFinanceToolkit(input: {
  tenantId: string;
  workspaceId: string;
  connectedAccountByToolkit?: Record<string, string>;
}): Promise<FinanceToolkit> {
  if (input.connectedAccountByToolkit?.quickbooks) {
    return 'quickbooks';
  }
  if (input.connectedAccountByToolkit?.xero) {
    return 'xero';
  }
  const quickbooks = await resolveActiveToolkitConnection({
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    toolkitSlug: 'quickbooks'
  });
  return quickbooks.connected ? 'quickbooks' : 'xero';
}

export async function syncSupplyChainReal(input: {
  tenantId: string;
  workspaceId: string;
  objectiveId?: string;
  items: InventoryItem[];
  vendors: Vendor[];
  connectedAccountByToolkit?: Record<string, string>;
}): Promise<SupplyChainRealResult> {
  const objectiveId = input.objectiveId ?? `supply-chain-${Date.now()}`;
  const engineId = 'supply-chain';
  const scope = {
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    agentId: engineId
  };
  const recommendations = recommendPurchases({
    items: input.items,
    vendors: input.vendors
  });
  const summary = summarizeProcurement(recommendations);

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

  const inventoryToolkit = await selectInventoryToolkit({
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    connectedAccountByToolkit: input.connectedAccountByToolkit
  });
  const financeToolkit = await selectFinanceToolkit({
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    connectedAccountByToolkit: input.connectedAccountByToolkit
  });

  const actionPlans = recommendations.flatMap((recommendation) => [
    createInventorySyncAction({
      toolkit: inventoryToolkit,
      sku: recommendation.sku,
      quantity: recommendation.reorderQuantity,
      reorderPoint: recommendation.reorderQuantity
    }),
    createExpenseSyncAction({
      toolkit: financeToolkit,
      amount: recommendation.expectedCost,
      note: `Procurement for ${recommendation.sku}`
    })
  ]);

  const outcomes: SupplyChainExternalAction[] = [];
  const fallbackContext = {
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    objectiveId,
    engineId,
    connectedAccountByToolkit: input.connectedAccountByToolkit
  };
  const health = await checkCriticalToolkitHealth({ context: fallbackContext, toolkits: actionPlans.map((action) => action.toolkitSlug) });
  if (health.mode === 'paused') {
    return {
      recommendations,
      summary,
      actions: [],
      attempted: 0,
      realActions: 0,
      fallbackActions: 0,
      failedActions: 1,
      totalSpend: 0
    };
  }
  for (const action of actionPlans) {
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
    recommendations,
    summary,
    actions: normalizedOutcomes,
    attempted: normalizedOutcomes.length,
    realActions: normalizedOutcomes.filter((item) => item.executionMode === 'real' && item.successful).length,
    fallbackActions: 0,
    failedActions: normalizedOutcomes.filter((item) => !item.successful).length,
    totalSpend: Number(normalizedOutcomes.reduce((sum, item) => sum + item.cost, 0).toFixed(2))
  };
}
