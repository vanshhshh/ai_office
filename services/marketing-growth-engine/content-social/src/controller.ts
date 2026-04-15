import {
  averageCtr,
  generateContentPlan,
  pickTopAssets,
  publishContentPlanReal,
  type ContentChannel
} from './service';

export const contentController = {
  generateContentPlan,
  pickTopAssets,
  averageCtr,
  publishContentPlanReal
};

export function runContentPipeline(input: {
  campaignName: string;
  themes: Array<{
    title: string;
    audience: string;
    painPoint: string;
    offer: string;
  }>;
  channels: ContentChannel[];
  variantsPerTheme?: number;
  topN?: number;
}) {
  const plan = generateContentPlan(input);
  const topAssets = pickTopAssets(plan.assets, input.topN ?? 6);

  return {
    plan,
    topAssets,
    averageCtr: averageCtr(topAssets)
  };
}

export async function runContentPipelineReal(input: {
  tenantId: string;
  workspaceId: string;
  objectiveId?: string;
  campaignName: string;
  themes: Array<{
    title: string;
    audience: string;
    painPoint: string;
    offer: string;
  }>;
  channels: ContentChannel[];
  variantsPerTheme?: number;
  topN?: number;
  maxActionsPerRun?: number;
  connectedAccountByToolkit?: Record<string, string>;
}) {
  const base = runContentPipeline(input);
  const publish = await publishContentPlanReal({
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    objectiveId: input.objectiveId,
    assets: base.topAssets,
    maxActionsPerRun: input.maxActionsPerRun,
    connectedAccountByToolkit: input.connectedAccountByToolkit
  });

  return {
    ...base,
    publish
  };
}
