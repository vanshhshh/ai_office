import {
  enrichAndPushLeadsReal,
  enrichAndScoreLeads,
  generateLeadsFromSources,
  qualifyLeads,
  summarizeLeadQuality,
  type IcpProfile,
  type LeadSourceInput
} from './service';

export const leadIntelligenceController = {
  generateLeadsFromSources,
  enrichAndScoreLeads,
  qualifyLeads,
  summarizeLeadQuality,
  enrichAndPushLeadsReal
};

export function runLeadPipeline(input: {
  sources: LeadSourceInput[];
  icp: IcpProfile;
  qualificationThreshold?: number;
}) {
  const rawLeads = generateLeadsFromSources(input.sources);
  const scoredLeads = enrichAndScoreLeads(rawLeads, input.icp);
  const qualifiedLeads = qualifyLeads(scoredLeads, input.qualificationThreshold ?? 72);
  const summary = summarizeLeadQuality(scoredLeads, qualifiedLeads);

  return {
    rawLeads,
    scoredLeads,
    qualifiedLeads,
    summary
  };
}

export async function runLeadPipelineReal(input: {
  tenantId: string;
  workspaceId: string;
  objectiveId?: string;
  sources: LeadSourceInput[];
  icp: IcpProfile;
  qualificationThreshold?: number;
  maxActionsPerRun?: number;
  connectedAccountByToolkit?: Record<string, string>;
}) {
  const rawLeads = generateLeadsFromSources(input.sources);
  const scoredLeads = enrichAndScoreLeads(rawLeads, input.icp);
  const qualifiedLeads = qualifyLeads(scoredLeads, input.qualificationThreshold ?? 72);
  const summary = summarizeLeadQuality(scoredLeads, qualifiedLeads);
  const sync = await enrichAndPushLeadsReal({
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    objectiveId: input.objectiveId,
    leads: rawLeads,
    icp: input.icp,
    threshold: input.qualificationThreshold,
    maxActionsPerRun: input.maxActionsPerRun,
    connectedAccountByToolkit: input.connectedAccountByToolkit
  });

  return {
    rawLeads,
    scoredLeads,
    qualifiedLeads,
    summary,
    sync
  };
}
