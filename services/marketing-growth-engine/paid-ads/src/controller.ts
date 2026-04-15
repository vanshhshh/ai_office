import {
  allocateBudget,
  launchCampaign,
  launchCampaignReal,
  optimizeBudgetMix,
  type CampaignInput
} from './service';

export const paidAdsController = {
  allocateBudget,
  launchCampaign,
  launchCampaignReal,
  optimizeBudgetMix
};

export function runPaidAdsCycle(input: {
  name: string;
  budget: number;
  creativeQuality: number;
  landingPageConversionRate: number;
  averageDealValue: number;
  targetCpl: number;
}) {
  const campaign = launchCampaign({
    name: input.name,
    totalBudget: input.budget,
    objective: 'lead_generation',
    creativeQuality: input.creativeQuality,
    landingPageConversionRate: input.landingPageConversionRate,
    averageDealValue: input.averageDealValue
  });

  const optimization = optimizeBudgetMix(campaign, input.targetCpl);

  return {
    campaign,
    optimization
  };
}

export async function runPaidAdsCycleReal(input: {
  tenantId: string;
  workspaceId: string;
  objectiveId?: string;
  campaign: CampaignInput;
  maxChannelsPerRun?: number;
  connectedAccountByToolkit?: Record<string, string>;
}) {
  const campaign = await launchCampaignReal({
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    objectiveId: input.objectiveId,
    campaign: input.campaign,
    maxChannelsPerRun: input.maxChannelsPerRun,
    connectedAccountByToolkit: input.connectedAccountByToolkit
  });

  const optimization = optimizeBudgetMix(campaign.campaign, 8_000);
  return {
    campaign,
    optimization
  };
}
