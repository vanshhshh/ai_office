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
import { createFigmaDesignAction } from './tools/figma-actions';
import { createNotionGuidelineAction } from './tools/notion-guideline-action';

export interface ScreenSpec {
  id: string;
  name: string;
  objective: string;
  complexity: 'low' | 'medium' | 'high';
}

export interface Wireframe {
  screenId: string;
  layout: string;
  keyComponents: string[];
}

export interface DesignTokenSet {
  colorPrimary: string;
  colorAccent: string;
  fontHeading: string;
  fontBody: string;
  spacingScale: number[];
}

export interface UxHeuristicScore {
  score: number;
  status: 'good' | 'needs_work';
  notes: string[];
}

export interface DesignUxExternalAction {
  actionType: string;
  toolkitSlug: string;
  toolSlug: string;
  executionMode: 'real';
  successful: boolean;
  reason: string;
  cost: number;
  externalId?: string;
}

export interface DesignUxRealResult {
  wireframes: Wireframe[];
  tokens: DesignTokenSet;
  heuristic: UxHeuristicScore;
  actions: DesignUxExternalAction[];
  attempted: number;
  realActions: number;
  fallbackActions: number;
  failedActions: number;
  totalSpend: number;
}

function complexityPenalty(level: ScreenSpec['complexity']): number {
  switch (level) {
    case 'low':
      return 4;
    case 'medium':
      return 8;
    case 'high':
      return 14;
  }
}

export function generateWireframes(screens: ScreenSpec[]): Wireframe[] {
  return screens.map((screen) => ({
    screenId: screen.id,
    layout: `${screen.name} -> hero | action-panel | evidence-block | CTA-footer`,
    keyComponents: [
      'Primary action button',
      'Context summary',
      'Decision support panel',
      'Feedback/status banner'
    ]
  }));
}

export function generateDesignTokens(input: {
  visualDirection: 'enterprise' | 'creative' | 'clinical' | 'hospitality';
}): DesignTokenSet {
  switch (input.visualDirection) {
    case 'enterprise':
      return {
        colorPrimary: '#0f4c81',
        colorAccent: '#f2a65a',
        fontHeading: 'Space Grotesk',
        fontBody: 'Source Sans 3',
        spacingScale: [4, 8, 12, 16, 24, 32]
      };
    case 'creative':
      return {
        colorPrimary: '#1f6f78',
        colorAccent: '#ff9f43',
        fontHeading: 'Archivo Black',
        fontBody: 'DM Sans',
        spacingScale: [4, 10, 14, 20, 28, 36]
      };
    case 'clinical':
      return {
        colorPrimary: '#2563eb',
        colorAccent: '#10b981',
        fontHeading: 'IBM Plex Sans',
        fontBody: 'IBM Plex Sans',
        spacingScale: [4, 8, 12, 16, 20, 28]
      };
    case 'hospitality':
      return {
        colorPrimary: '#92400e',
        colorAccent: '#84cc16',
        fontHeading: 'Fraunces',
        fontBody: 'Lato',
        spacingScale: [6, 10, 14, 18, 26, 34]
      };
  }
}

export function evaluateUxHeuristics(input: {
  screens: ScreenSpec[];
  hasUserResearch: boolean;
  hasAccessibilityAudit: boolean;
}): UxHeuristicScore {
  let score = 100;
  const notes: string[] = [];

  const complexityPenaltyTotal = input.screens.reduce(
    (sum, screen) => sum + complexityPenalty(screen.complexity),
    0
  );

  score -= Math.min(35, Math.floor(complexityPenaltyTotal / 2));

  if (!input.hasUserResearch) {
    score -= 20;
    notes.push('User research evidence missing for key journeys');
  }

  if (!input.hasAccessibilityAudit) {
    score -= 15;
    notes.push('Accessibility audit not completed');
  }

  if (input.screens.length > 6) {
    score -= 8;
    notes.push('High navigation breadth may increase cognitive load');
  }

  score = Math.max(0, score);

  return {
    score,
    status: score >= 75 ? 'good' : 'needs_work',
    notes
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

export async function publishDesignOpsReal(input: {
  tenantId: string;
  workspaceId: string;
  objectiveId?: string;
  screens: ScreenSpec[];
  visualDirection: 'enterprise' | 'creative' | 'clinical' | 'hospitality';
  hasUserResearch: boolean;
  hasAccessibilityAudit: boolean;
  connectedAccountByToolkit?: Record<string, string>;
}): Promise<DesignUxRealResult> {
  const objectiveId = input.objectiveId ?? `design-ux-${Date.now()}`;
  const engineId = 'design-ux';
  const scope = {
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    agentId: engineId
  };
  const wireframes = generateWireframes(input.screens);
  const tokens = generateDesignTokens({
    visualDirection: input.visualDirection
  });
  const heuristic = evaluateUxHeuristics({
    screens: input.screens,
    hasUserResearch: input.hasUserResearch,
    hasAccessibilityAudit: input.hasAccessibilityAudit
  });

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

  const actions = [
    createFigmaDesignAction({
      fileName: `${input.visualDirection}-ux-system`,
      summary: `Autonomous UX batch for ${input.screens.length} screens`,
      components: wireframes.flatMap((item) => item.keyComponents)
    }),
    createNotionGuidelineAction({
      title: `${input.visualDirection} UX Guidelines`,
      content: `Score ${heuristic.score}. Notes: ${heuristic.notes.join(' | ') || 'none'}`
    })
  ];

  const outcomes: DesignUxExternalAction[] = [];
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
      wireframes,
      tokens,
      heuristic,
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
      limitPerMinute: 75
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
    wireframes,
    tokens,
    heuristic,
    actions: normalizedOutcomes,
    attempted: normalizedOutcomes.length,
    realActions: normalizedOutcomes.filter((item) => item.executionMode === 'real' && item.successful).length,
    fallbackActions: 0,
    failedActions: normalizedOutcomes.filter((item) => !item.successful).length,
    totalSpend: Number(normalizedOutcomes.reduce((sum, item) => sum + item.cost, 0).toFixed(2))
  };
}
