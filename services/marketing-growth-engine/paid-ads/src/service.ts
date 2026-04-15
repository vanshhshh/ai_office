import { executeToolForTenant } from '../../../../packages/composio-integration/src';
import {
  checkBudget,
  commitSpend,
  configureBudget,
  getBudgetState
} from '../../../autonomy-control-layer/budget-governor/src/service';
import { recordAuditEvent } from '../../../governance-risk-engine/audit-risk-intelligence/src/service';

export type PaidChannel = 'google' | 'meta' | 'linkedin';

export interface ChannelBudget {
  channel: PaidChannel;
  budget: number;
}

export interface ChannelPerformance {
  channel: PaidChannel;
  spend: number;
  cpc: number;
  clicks: number;
  conversions: number;
  cpl: number;
}

export interface CampaignInput {
  name: string;
  totalBudget: number;
  objective: 'lead_generation' | 'retargeting';
  creativeQuality: number;
  landingPageConversionRate: number;
  averageDealValue: number;
  channelWeights?: Partial<Record<PaidChannel, number>>;
}

export interface CampaignResult {
  name: string;
  totalSpend: number;
  totalClicks: number;
  totalConversions: number;
  cpl: number;
  roas: number;
  channelPerformance: ChannelPerformance[];
}

export interface BudgetOptimization {
  targetCpl: number;
  recommendedAllocations: ChannelBudget[];
  note: string;
}

export interface PaidAdsDispatchAction {
  channel: PaidChannel;
  toolkitSlug?: string;
  toolSlug?: string;
  successful: boolean;
  reason: string;
  committedSpend: number;
  externalId?: string;
}

export interface PaidAdsRealLaunchResult {
  campaign: CampaignResult;
  actions: PaidAdsDispatchAction[];
  attempted: number;
  successful: number;
  failed: number;
  totalCommittedSpend: number;
}

const defaultWeights: Record<PaidChannel, number> = {
  google: 0.42,
  meta: 0.33,
  linkedin: 0.25
};

const defaultCpc: Record<PaidChannel, number> = {
  google: 55,
  meta: 38,
  linkedin: 92
};

const CHANNEL_TOOLKIT: Record<PaidChannel, string> = {
  google: 'googleads',
  meta: 'meta_ads',
  linkedin: 'linkedin'
};

const CHANNEL_TOOL_SLUG: Record<PaidChannel, string> = {
  google: 'GOOGLEADS_CREATE_CAMPAIGN',
  meta: 'METAADS_CREATE_CAMPAIGN',
  linkedin: 'LINKEDIN_CREATE_POST'
};

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function allocateBudget(
  totalBudget: number,
  weights: Partial<Record<PaidChannel, number>> = {}
): ChannelBudget[] {
  const normalizedWeights: Record<PaidChannel, number> = {
    google: weights.google ?? defaultWeights.google,
    meta: weights.meta ?? defaultWeights.meta,
    linkedin: weights.linkedin ?? defaultWeights.linkedin
  };

  const weightSum = normalizedWeights.google + normalizedWeights.meta + normalizedWeights.linkedin;

  const allocations: ChannelBudget[] = (Object.keys(normalizedWeights) as PaidChannel[]).map((channel) => ({
    channel,
    budget: Number(((totalBudget * normalizedWeights[channel]) / weightSum).toFixed(2))
  }));

  return allocations;
}

export function launchCampaign(input: CampaignInput): CampaignResult {
  const qualityMultiplier = clamp(input.creativeQuality, 0.6, 1.4);
  const landingRate = clamp(input.landingPageConversionRate, 0.01, 0.2);
  const budgets = allocateBudget(input.totalBudget, input.channelWeights);

  const channelPerformance = budgets.map((budget) => {
    const cpc = defaultCpc[budget.channel];
    const clicks = Math.floor(budget.budget / cpc);
    const channelConversionBoost: Record<PaidChannel, number> = {
      google: 1.0,
      meta: 0.82,
      linkedin: 1.12
    };

    const conversions = Math.max(
      0,
      Math.floor(clicks * landingRate * qualityMultiplier * channelConversionBoost[budget.channel])
    );

    const spend = Number(budget.budget.toFixed(2));
    const cpl = conversions === 0 ? spend : Number((spend / conversions).toFixed(2));

    return {
      channel: budget.channel,
      spend,
      cpc,
      clicks,
      conversions,
      cpl
    };
  });

  const totalSpend = Number(channelPerformance.reduce((sum, item) => sum + item.spend, 0).toFixed(2));
  const totalClicks = channelPerformance.reduce((sum, item) => sum + item.clicks, 0);
  const totalConversions = channelPerformance.reduce((sum, item) => sum + item.conversions, 0);
  const cpl = totalConversions === 0 ? totalSpend : Number((totalSpend / totalConversions).toFixed(2));

  const estimatedRevenue = totalConversions * input.averageDealValue * 0.1;
  const roas = totalSpend === 0 ? 0 : Number((estimatedRevenue / totalSpend).toFixed(2));

  return {
    name: input.name,
    totalSpend,
    totalClicks,
    totalConversions,
    cpl,
    roas,
    channelPerformance
  };
}

export function optimizeBudgetMix(
  campaign: CampaignResult,
  targetCpl: number,
  maxAdjustmentPct = 0.2
): BudgetOptimization {
  const totalSpend = campaign.totalSpend;

  const scored = campaign.channelPerformance.map((channel) => {
    const cplGap = targetCpl - channel.cpl;
    const score = cplGap >= 0 ? 1 + Math.min(maxAdjustmentPct, cplGap / Math.max(targetCpl, 1)) : 1 - Math.min(maxAdjustmentPct, Math.abs(cplGap) / Math.max(targetCpl, 1));
    return {
      channel: channel.channel,
      score: clamp(score, 0.5, 1.5)
    };
  });

  const scoreSum = scored.reduce((sum, item) => sum + item.score, 0);
  const recommendedAllocations = scored.map((item) => ({
    channel: item.channel,
    budget: Number(((totalSpend * item.score) / scoreSum).toFixed(2))
  }));

  return {
    targetCpl,
    recommendedAllocations,
    note:
      campaign.cpl <= targetCpl
        ? 'Campaign is below target CPL. Reinvest on best-performing channels.'
        : 'Campaign is above target CPL. Shift budget away from high CPL channels.'
  };
}

export async function launchCampaignReal(input: {
  tenantId: string;
  workspaceId: string;
  objectiveId?: string;
  campaign: CampaignInput;
  connectedAccountByToolkit?: Record<string, string>;
  maxChannelsPerRun?: number;
}): Promise<PaidAdsRealLaunchResult> {
  const simulation = launchCampaign(input.campaign);
  const actions: PaidAdsDispatchAction[] = [];
  const engineId = 'paid-ads';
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
      monthlyCeiling: 1_200_000,
      currency: 'INR'
    });
  }

  const maxChannels = Math.max(
    1,
    Math.min(
      simulation.channelPerformance.length,
      input.maxChannelsPerRun ?? simulation.channelPerformance.length
    )
  );

  for (const channelMetric of simulation.channelPerformance.slice(0, maxChannels)) {
    const toolkitSlug = CHANNEL_TOOLKIT[channelMetric.channel];
    const toolSlug = CHANNEL_TOOL_SLUG[channelMetric.channel];
    const budgetDecision = checkBudget(engineId, channelMetric.spend, scope);
    if (!budgetDecision.allowed) {
      actions.push({
        channel: channelMetric.channel,
        toolkitSlug,
        toolSlug,
        successful: false,
        reason: budgetDecision.reason,
        committedSpend: 0
      });
      await recordAuditEvent({
        objectiveId: input.objectiveId ?? 'paid-ads-launch-real',
        engineId,
        tenantId: input.tenantId,
        workspaceId: input.workspaceId,
        agentId: engineId,
        action: `budget_block_${channelMetric.channel}`,
        status: 'warning',
        riskImpact: 18
      });
      continue;
    }

    const execution = await executeToolForTenant({
      tenantId: input.tenantId,
      workspaceId: input.workspaceId,
      toolSlug,
      arguments: {
        campaignName: input.campaign.name,
        channel: channelMetric.channel,
        objective: input.campaign.objective,
        budget: channelMetric.spend,
        expectedClicks: channelMetric.clicks,
        expectedConversions: channelMetric.conversions,
        cpl: channelMetric.cpl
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
        amount: channelMetric.spend,
        objectiveId: input.objectiveId,
        note: `Campaign launch ${channelMetric.channel}`
      });
    }

    actions.push({
      channel: channelMetric.channel,
      toolkitSlug,
      toolSlug,
      successful: execution.successful,
      reason: execution.successful ? 'Campaign action executed' : execution.error ?? 'Tool action failed',
      committedSpend: execution.successful ? channelMetric.spend : 0,
      externalId:
        typeof execution.data.id === 'string'
          ? execution.data.id
          : typeof execution.data.campaignId === 'string'
            ? execution.data.campaignId
            : undefined
    });

    await recordAuditEvent({
      objectiveId: input.objectiveId ?? 'paid-ads-launch-real',
      engineId,
      tenantId: input.tenantId,
      workspaceId: input.workspaceId,
      agentId: engineId,
      action: `launch_${channelMetric.channel}`,
      status: execution.successful ? 'success' : 'failure',
      riskImpact: execution.successful ? 6 : 28
    });
  }

  const successful = actions.filter((item) => item.successful).length;
  const failed = actions.length - successful;
  const totalCommittedSpend = Number(
    actions.reduce((sum, item) => sum + item.committedSpend, 0).toFixed(2)
  );

  return {
    campaign: simulation,
    actions,
    attempted: actions.length,
    successful,
    failed,
    totalCommittedSpend
  };
}
