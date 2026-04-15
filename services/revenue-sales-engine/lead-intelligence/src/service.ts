import { executeToolForTenant } from '../../../../packages/composio-integration/src';
import {
  checkBudget,
  commitSpend,
  configureBudget,
  getBudgetState
} from '../../../autonomy-control-layer/budget-governor/src/service';
import { recordAuditEvent } from '../../../governance-risk-engine/audit-risk-intelligence/src/service';

export type LeadSource = 'paid_ads' | 'seo' | 'referral' | 'organic_social';

export interface RawLead {
  id: string;
  source: LeadSource;
  company: string;
  role: string;
  industry: string;
  employeeCount: number;
  geography: string;
  email: string;
}

export interface EnrichedLead extends RawLead {
  fitScore: number;
  intentScore: number;
  totalScore: number;
}

export interface LeadSourceInput {
  source: LeadSource;
  volume: number;
  industry: string;
  geography: string;
}

export interface IcpProfile {
  targetIndustries: string[];
  buyerRoles: string[];
  minEmployees: number;
  maxEmployees: number;
}

export interface LeadQualitySummary {
  totalLeads: number;
  qualifiedLeads: number;
  qualificationRate: number;
  averageScore: number;
  sourceMix: Record<LeadSource, number>;
}

export interface LeadSyncAction {
  leadId: string;
  toolkitSlug: string;
  toolSlug: string;
  successful: boolean;
  reason: string;
  cost: number;
}

export interface RealLeadSyncResult {
  qualifiedLeads: EnrichedLead[];
  actions: LeadSyncAction[];
  attempted: number;
  successful: number;
  failed: number;
  totalSpend: number;
}

const rolePool = [
  'Founder',
  'CEO',
  'COO',
  'VP Growth',
  'Head of Marketing',
  'Marketing Manager',
  'Revenue Operations Manager'
] as const;

function deterministicValue(seed: string, min: number, max: number): number {
  let sum = 0;
  for (let i = 0; i < seed.length; i += 1) {
    sum += seed.charCodeAt(i) * (i + 1);
  }

  const range = max - min;
  if (range <= 0) {
    return min;
  }

  return min + (sum % (range + 1));
}

function clampScore(value: number): number {
  return Math.max(0, Math.min(100, value));
}

const TOOLKIT_SEQUENCE = ['hubspot', 'salesforce', 'apollo'] as const;
const TOOLKIT_TOOL_SLUG: Record<(typeof TOOLKIT_SEQUENCE)[number], string> = {
  hubspot: 'HUBSPOT_CREATE_CONTACT',
  salesforce: 'SALESFORCE_CREATE_LEAD',
  apollo: 'APOLLO_ENRICH_CONTACT'
};

export function generateLeadsFromSources(inputs: LeadSourceInput[]): RawLead[] {
  const leads: RawLead[] = [];

  for (const sourceInput of inputs) {
    for (let index = 0; index < sourceInput.volume; index += 1) {
      const seed = `${sourceInput.source}:${sourceInput.industry}:${sourceInput.geography}:${index}`;
      const employeeCount = deterministicValue(seed, 8, 1200);
      const role = rolePool[deterministicValue(seed + ':role', 0, rolePool.length - 1)];
      const companySlug = `${sourceInput.industry}`.toLowerCase().replace(/\s+/g, '-');
      const company = `${companySlug}-company-${index + 1}`;
      const email = `contact-${index + 1}@${company}.com`;

      leads.push({
        id: `${sourceInput.source}-${company}-${index + 1}`,
        source: sourceInput.source,
        company,
        role,
        industry: sourceInput.industry,
        employeeCount,
        geography: sourceInput.geography,
        email
      });
    }
  }

  return leads;
}

export function enrichAndScoreLeads(leads: RawLead[], icp: IcpProfile): EnrichedLead[] {
  return leads.map((lead) => {
    const industryMatch = icp.targetIndustries.includes(lead.industry) ? 35 : 18;
    const roleMatch = icp.buyerRoles.includes(lead.role) ? 30 : 12;
    const sizeMatch =
      lead.employeeCount >= icp.minEmployees && lead.employeeCount <= icp.maxEmployees ? 25 : 8;

    const fitScore = clampScore(industryMatch + roleMatch + sizeMatch);

    const sourceIntentBoost: Record<LeadSource, number> = {
      paid_ads: 28,
      seo: 24,
      referral: 30,
      organic_social: 18
    };

    const intentVariance = deterministicValue(`${lead.id}:intent`, -7, 7);
    const intentScore = clampScore(sourceIntentBoost[lead.source] + 48 + intentVariance);
    const totalScore = clampScore(Math.round(fitScore * 0.55 + intentScore * 0.45));

    return {
      ...lead,
      fitScore,
      intentScore,
      totalScore
    };
  });
}

export function qualifyLeads(leads: EnrichedLead[], threshold = 72): EnrichedLead[] {
  return leads
    .filter((lead) => lead.totalScore >= threshold)
    .sort((a, b) => b.totalScore - a.totalScore);
}

export function summarizeLeadQuality(
  allLeads: EnrichedLead[],
  qualifiedLeads: EnrichedLead[]
): LeadQualitySummary {
  const totalLeads = allLeads.length;
  const qualifiedCount = qualifiedLeads.length;

  const sourceMix: Record<LeadSource, number> = {
    paid_ads: 0,
    seo: 0,
    referral: 0,
    organic_social: 0
  };

  for (const lead of allLeads) {
    sourceMix[lead.source] += 1;
  }

  const averageScore =
    totalLeads === 0
      ? 0
      : Number(
          (
            allLeads.reduce((sum, lead) => sum + lead.totalScore, 0) / totalLeads
          ).toFixed(2)
        );

  return {
    totalLeads,
    qualifiedLeads: qualifiedCount,
    qualificationRate: totalLeads === 0 ? 0 : Number(((qualifiedCount / totalLeads) * 100).toFixed(2)),
    averageScore,
    sourceMix
  };
}

export async function enrichAndPushLeadsReal(input: {
  tenantId: string;
  workspaceId: string;
  objectiveId?: string;
  leads: RawLead[];
  icp: IcpProfile;
  threshold?: number;
  maxActionsPerRun?: number;
  connectedAccountByToolkit?: Record<string, string>;
}): Promise<RealLeadSyncResult> {
  const scored = enrichAndScoreLeads(input.leads, input.icp);
  const qualifiedLeads = qualifyLeads(scored, input.threshold ?? 72);
  const actions: LeadSyncAction[] = [];
  const engineId = 'lead-intelligence';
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
      monthlyCeiling: 300_000,
      currency: 'INR'
    });
  }

  const maxActions = Math.max(1, input.maxActionsPerRun ?? qualifiedLeads.length);
  const selectedLeads = qualifiedLeads.slice(0, maxActions);
  const actionCost = 40;

  for (const [index, lead] of selectedLeads.entries()) {
    const toolkitSlug = TOOLKIT_SEQUENCE[index % TOOLKIT_SEQUENCE.length];
    const toolSlug = TOOLKIT_TOOL_SLUG[toolkitSlug];
    const budgetDecision = checkBudget(engineId, actionCost, scope);
    if (!budgetDecision.allowed) {
      actions.push({
        leadId: lead.id,
        toolkitSlug,
        toolSlug,
        successful: false,
        reason: budgetDecision.reason,
        cost: 0
      });
      await recordAuditEvent({
        objectiveId: input.objectiveId ?? 'lead-sync-real',
        engineId,
        tenantId: input.tenantId,
        workspaceId: input.workspaceId,
        agentId: engineId,
        action: 'budget_block_sync',
        status: 'warning',
        riskImpact: 15
      });
      continue;
    }

    const execution = await executeToolForTenant({
      tenantId: input.tenantId,
      workspaceId: input.workspaceId,
      toolSlug,
      arguments: {
        leadId: lead.id,
        email: lead.email,
        company: lead.company,
        role: lead.role,
        industry: lead.industry,
        geography: lead.geography,
        fitScore: lead.fitScore,
        intentScore: lead.intentScore,
        totalScore: lead.totalScore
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
        note: `Lead sync ${toolkitSlug}`
      });
    }

    actions.push({
      leadId: lead.id,
      toolkitSlug,
      toolSlug,
      successful: execution.successful,
      reason: execution.successful ? 'Lead synced to external tool' : execution.error ?? 'Tool action failed',
      cost: execution.successful ? actionCost : 0
    });

    await recordAuditEvent({
      objectiveId: input.objectiveId ?? 'lead-sync-real',
      engineId,
      tenantId: input.tenantId,
      workspaceId: input.workspaceId,
      agentId: engineId,
      action: `sync_${toolkitSlug}`,
      status: execution.successful ? 'success' : 'failure',
      riskImpact: execution.successful ? 5 : 21
    });
  }

  const successful = actions.filter((action) => action.successful).length;
  const failed = actions.length - successful;
  const totalSpend = actions.reduce((sum, action) => sum + action.cost, 0);

  return {
    qualifiedLeads,
    actions,
    attempted: actions.length,
    successful,
    failed,
    totalSpend
  };
}
