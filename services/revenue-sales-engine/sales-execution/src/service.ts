import type { LeadResponse } from '../../outreach-communication/src/service';
import { executeToolForTenant } from '../../../../packages/composio-integration/src';
import {
  checkBudget,
  commitSpend,
  configureBudget,
  getBudgetState
} from '../../../autonomy-control-layer/budget-governor/src/service';
import { recordAuditEvent } from '../../../governance-risk-engine/audit-risk-intelligence/src/service';

export type PipelineStage =
  | 'new'
  | 'qualified'
  | 'discovery'
  | 'proposal'
  | 'negotiation'
  | 'won'
  | 'lost';

export interface Opportunity {
  id: string;
  leadId: string;
  stage: PipelineStage;
  value: number;
  winProbability: number;
}

export interface SalesCycleResult {
  opportunities: Opportunity[];
  wonDeals: Opportunity[];
  lostDeals: Opportunity[];
  forecastRevenue: number;
  closedRevenue: number;
  winRate: number;
}

export interface SalesSyncAction {
  opportunityId: string;
  toolkitSlug: string;
  toolSlug: string;
  successful: boolean;
  reason: string;
  cost: number;
}

export interface SalesCycleRealResult extends SalesCycleResult {
  actions: SalesSyncAction[];
  attempted: number;
  successfulActions: number;
  failedActions: number;
  totalSpend: number;
}

function deterministicFloat(seed: string): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 33 + seed.charCodeAt(i)) >>> 0;
  }

  return (hash % 1000) / 1000;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function createOpportunities(
  responses: LeadResponse[],
  input: { baseDealValue: number }
): Opportunity[] {
  return responses
    .filter((response) => response.replied)
    .map((response, index) => {
      const stage: PipelineStage = response.meetingBooked ? 'discovery' : 'qualified';
      const valueMultiplier = response.meetingBooked ? 1.2 : 0.9;
      const value = Math.round(input.baseDealValue * valueMultiplier);
      const initialProbability = response.meetingBooked ? 0.42 : 0.24;

      return {
        id: `opp-${index + 1}-${response.leadId}`,
        leadId: response.leadId,
        stage,
        value,
        winProbability: initialProbability
      };
    });
}

export function advancePipeline(opportunities: Opportunity[]): Opportunity[] {
  return opportunities.map((opportunity) => {
    const advancementRoll = deterministicFloat(`${opportunity.id}:advance`);

    let stage = opportunity.stage;
    let winProbability = opportunity.winProbability;

    if (stage === 'qualified' && advancementRoll <= 0.7) {
      stage = 'discovery';
      winProbability += 0.08;
    }

    if (stage === 'discovery' && advancementRoll <= 0.58) {
      stage = 'proposal';
      winProbability += 0.1;
    }

    if (stage === 'proposal' && advancementRoll <= 0.46) {
      stage = 'negotiation';
      winProbability += 0.1;
    }

    return {
      ...opportunity,
      stage,
      winProbability: clamp(Number(winProbability.toFixed(2)), 0.05, 0.92)
    };
  });
}

export function closeDeals(opportunities: Opportunity[]): {
  wonDeals: Opportunity[];
  lostDeals: Opportunity[];
} {
  const wonDeals: Opportunity[] = [];
  const lostDeals: Opportunity[] = [];

  for (const opportunity of opportunities) {
    const closeRoll = deterministicFloat(`${opportunity.id}:close`);

    if (closeRoll <= opportunity.winProbability) {
      wonDeals.push({ ...opportunity, stage: 'won' });
    } else {
      lostDeals.push({ ...opportunity, stage: 'lost' });
    }
  }

  return {
    wonDeals,
    lostDeals
  };
}

export function forecastRevenue(opportunities: Opportunity[]): number {
  return Math.round(
    opportunities.reduce((sum, opportunity) => sum + opportunity.value * opportunity.winProbability, 0)
  );
}

export function runSalesCycle(
  responses: LeadResponse[],
  input: { baseDealValue: number }
): SalesCycleResult {
  const created = createOpportunities(responses, input);
  const advanced = advancePipeline(created);
  const closures = closeDeals(advanced);

  const forecast = forecastRevenue(advanced);
  const closedRevenue = closures.wonDeals.reduce((sum, deal) => sum + deal.value, 0);
  const totalClosed = closures.wonDeals.length + closures.lostDeals.length;
  const winRate = totalClosed === 0 ? 0 : Number(((closures.wonDeals.length / totalClosed) * 100).toFixed(2));

  return {
    opportunities: advanced,
    wonDeals: closures.wonDeals,
    lostDeals: closures.lostDeals,
    forecastRevenue: forecast,
    closedRevenue,
    winRate
  };
}

const CRM_TOOLKIT_SLUGS = ['hubspot', 'salesforce'] as const;
const CRM_TOOL_SLUG: Record<(typeof CRM_TOOLKIT_SLUGS)[number], string> = {
  hubspot: 'HUBSPOT_CREATE_DEAL',
  salesforce: 'SALESFORCE_CREATE_OPPORTUNITY'
};

export async function runSalesCycleReal(input: {
  tenantId: string;
  workspaceId: string;
  objectiveId?: string;
  responses: LeadResponse[];
  baseDealValue: number;
  maxActionsPerRun?: number;
  connectedAccountByToolkit?: Record<string, string>;
}): Promise<SalesCycleRealResult> {
  const cycle = runSalesCycle(input.responses, {
    baseDealValue: input.baseDealValue
  });
  const actions: SalesSyncAction[] = [];
  const engineId = 'sales-execution';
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
      monthlyCeiling: 450_000,
      currency: 'INR'
    });
  }

  const maxActions = Math.max(
    1,
    input.maxActionsPerRun ?? cycle.opportunities.length + cycle.wonDeals.length
  );
  let consumed = 0;

  for (const [index, opportunity] of cycle.opportunities.entries()) {
    if (consumed >= maxActions) {
      break;
    }

    const toolkitSlug = CRM_TOOLKIT_SLUGS[index % CRM_TOOLKIT_SLUGS.length];
    const toolSlug = CRM_TOOL_SLUG[toolkitSlug];
    const actionCost = 52;
    const budgetDecision = checkBudget(engineId, actionCost, scope);
    if (!budgetDecision.allowed) {
      actions.push({
        opportunityId: opportunity.id,
        toolkitSlug,
        toolSlug,
        successful: false,
        reason: budgetDecision.reason,
        cost: 0
      });
      await recordAuditEvent({
        objectiveId: input.objectiveId ?? 'sales-cycle-real',
        engineId,
        tenantId: input.tenantId,
        workspaceId: input.workspaceId,
        agentId: engineId,
        action: 'budget_block_crm_sync',
        status: 'warning',
        riskImpact: 16
      });
      consumed += 1;
      continue;
    }

    const execution = await executeToolForTenant({
      tenantId: input.tenantId,
      workspaceId: input.workspaceId,
      toolSlug,
      arguments: {
        opportunityId: opportunity.id,
        leadId: opportunity.leadId,
        stage: opportunity.stage,
        value: opportunity.value,
        winProbability: opportunity.winProbability
      },
      connectedAccountId: input.connectedAccountByToolkit?.[toolkitSlug],
      actionType: `tool_${toolSlug.toLowerCase()}`,
      toolkitSlug,
      objectiveId: input.objectiveId,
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
        amount: actionCost,
        objectiveId: input.objectiveId,
        note: `CRM sync ${toolkitSlug}`
      });
    }

    actions.push({
      opportunityId: opportunity.id,
      toolkitSlug,
      toolSlug,
      successful: execution.successful,
      reason: execution.successful ? 'Opportunity synced to CRM' : execution.error ?? 'Tool action failed',
      cost: execution.successful ? actionCost : 0
    });

    await recordAuditEvent({
      objectiveId: input.objectiveId ?? 'sales-cycle-real',
      engineId,
      tenantId: input.tenantId,
      workspaceId: input.workspaceId,
      agentId: engineId,
      action: `sync_${toolkitSlug}`,
      status: execution.successful ? 'success' : 'failure',
      riskImpact: execution.successful ? 5 : 22
    });

    consumed += 1;
  }

  for (const wonDeal of cycle.wonDeals) {
    if (consumed >= maxActions) {
      break;
    }

    const toolSlug = 'GMAIL_SEND_EMAIL';
    const toolkitSlug = 'gmail';
    const actionCost = 20;
    const budgetDecision = checkBudget(engineId, actionCost, scope);
    if (!budgetDecision.allowed) {
      actions.push({
        opportunityId: wonDeal.id,
        toolkitSlug,
        toolSlug,
        successful: false,
        reason: budgetDecision.reason,
        cost: 0
      });
      consumed += 1;
      continue;
    }

    const execution = await executeToolForTenant({
      tenantId: input.tenantId,
      workspaceId: input.workspaceId,
      toolSlug,
      arguments: {
        to: `owner+${wonDeal.leadId}@example.com`,
        subject: `Proposal package for ${wonDeal.leadId}`,
        body: `Deal ${wonDeal.id} moved to won at value ${wonDeal.value}. Send onboarding and contract packet.`
      },
      connectedAccountId: input.connectedAccountByToolkit?.[toolkitSlug],
      actionType: `tool_${toolSlug.toLowerCase()}`,
      toolkitSlug,
      objectiveId: input.objectiveId,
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
        amount: actionCost,
        objectiveId: input.objectiveId,
        note: 'Won-deal proposal dispatch'
      });
    }

    actions.push({
      opportunityId: wonDeal.id,
      toolkitSlug,
      toolSlug,
      successful: execution.successful,
      reason: execution.successful ? 'Proposal dispatch executed' : execution.error ?? 'Tool action failed',
      cost: execution.successful ? actionCost : 0
    });

    consumed += 1;
  }

  const successfulActions = actions.filter((action) => action.successful).length;
  const failedActions = actions.length - successfulActions;
  const totalSpend = actions.reduce((sum, action) => sum + action.cost, 0);

  return {
    ...cycle,
    actions,
    attempted: actions.length,
    successfulActions,
    failedActions,
    totalSpend
  };
}
