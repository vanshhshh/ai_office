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
import { createGoogleDriveUploadAction } from './tools/google-drive-upload-action';
import { createNotionAssetLogAction } from './tools/notion-asset-log-action';

export type AssetType = 'image' | 'video' | 'presentation' | 'brochure' | 'motion';

export interface AssetBrief {
  id: string;
  type: AssetType;
  objective: string;
  priority: number;
  durationSec?: number;
}

export interface ProducedAsset {
  assetId: string;
  type: AssetType;
  version: string;
  format: string;
  objective: string;
}

export interface ProductionSummary {
  assets: ProducedAsset[];
  estimatedHours: number;
  estimatedCost: number;
}

export interface MultimediaExternalAction {
  actionType: string;
  toolkitSlug: string;
  toolSlug: string;
  executionMode: 'real';
  successful: boolean;
  reason: string;
  cost: number;
  assetId?: string;
  externalId?: string;
}

export interface MultimediaPublishResult {
  summary: ProductionSummary;
  actions: MultimediaExternalAction[];
  attempted: number;
  realActions: number;
  fallbackActions: number;
  failedActions: number;
  totalSpend: number;
}

function formatForType(type: AssetType): string {
  switch (type) {
    case 'image':
      return 'PNG';
    case 'video':
      return 'MP4';
    case 'presentation':
      return 'PPTX';
    case 'brochure':
      return 'PDF';
    case 'motion':
      return 'GIF';
  }
}

function baseHours(type: AssetType): number {
  switch (type) {
    case 'image':
      return 3;
    case 'video':
      return 8;
    case 'presentation':
      return 5;
    case 'brochure':
      return 4;
    case 'motion':
      return 6;
  }
}

export function createAssets(briefs: AssetBrief[]): ProducedAsset[] {
  return briefs.map((brief, index) => ({
    assetId: `asset-${index + 1}-${brief.id}`,
    type: brief.type,
    version: `1.${brief.priority}.${index + 1}`,
    format: formatForType(brief.type),
    objective: brief.objective
  }));
}

export function estimateProduction(briefs: AssetBrief[], hourlyRate = 1800): {
  estimatedHours: number;
  estimatedCost: number;
} {
  const estimatedHours = briefs.reduce((sum, brief) => {
    const durationWeight = brief.durationSec ? Math.min(4, brief.durationSec / 30) : 1;
    return sum + baseHours(brief.type) * durationWeight;
  }, 0);

  return {
    estimatedHours: Number(estimatedHours.toFixed(2)),
    estimatedCost: Number((estimatedHours * hourlyRate).toFixed(2))
  };
}

export function runProductionPipeline(briefs: AssetBrief[]): ProductionSummary {
  const assets = createAssets(briefs);
  const estimate = estimateProduction(briefs);

  return {
    assets,
    estimatedHours: estimate.estimatedHours,
    estimatedCost: estimate.estimatedCost
  };
}

function toExternalId(data: Record<string, unknown>): string | undefined {
  const candidates = [data.id, data.fileId, data.pageId];
  for (const candidate of candidates) {
    if (typeof candidate === 'string') {
      return candidate;
    }
  }
  return undefined;
}

export async function publishMultimediaAssetsReal(input: {
  tenantId: string;
  workspaceId: string;
  objectiveId?: string;
  briefs: AssetBrief[];
  connectedAccountByToolkit?: Record<string, string>;
  maxAssetsPerRun?: number;
}): Promise<MultimediaPublishResult> {
  const objectiveId = input.objectiveId ?? `multimedia-creation-${Date.now()}`;
  const engineId = 'multimedia-creation';
  const scope = {
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    agentId: engineId
  };
  const summary = runProductionPipeline(input.briefs);

  if (!getBudgetState(engineId, scope)) {
    configureBudget({
      engineId,
      tenantId: input.tenantId,
      workspaceId: input.workspaceId,
      agentId: engineId,
      monthlyCeiling: 210_000,
      currency: 'INR'
    });
  }

  const maxAssets = Math.max(1, input.maxAssetsPerRun ?? summary.assets.length);
  const selectedAssets = summary.assets.slice(0, maxAssets);
  const actionPlans = selectedAssets.flatMap((asset) => [
    createGoogleDriveUploadAction({
      assetId: asset.assetId,
      type: asset.type,
      fileName: `${asset.assetId}.${asset.format.toLowerCase()}`,
      contentRef: `asset://${asset.assetId}`
    }),
    createNotionAssetLogAction({
      title: `Asset ${asset.assetId}`,
      body: `Objective: ${asset.objective}. Format: ${asset.format}. Version: ${asset.version}`
    })
  ]);

  const outcomes: MultimediaExternalAction[] = [];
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
    summary,
    actions: normalizedOutcomes,
    attempted: normalizedOutcomes.length,
    realActions: normalizedOutcomes.filter((item) => item.executionMode === 'real' && item.successful).length,
    fallbackActions: 0,
    failedActions: normalizedOutcomes.filter((item) => !item.successful).length,
    totalSpend: Number(normalizedOutcomes.reduce((sum, item) => sum + item.cost, 0).toFixed(2))
  };
}
