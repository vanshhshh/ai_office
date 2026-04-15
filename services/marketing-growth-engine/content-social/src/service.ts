import { executeToolForTenant } from '../../../../packages/composio-integration/src';
import {
  checkBudget,
  commitSpend,
  configureBudget,
  getBudgetState
} from '../../../autonomy-control-layer/budget-governor/src/service';
import { recordAuditEvent } from '../../../governance-risk-engine/audit-risk-intelligence/src/service';

export type ContentChannel = 'linkedin' | 'instagram' | 'email' | 'youtube' | 'blog' | 'threads';

export interface ContentTheme {
  title: string;
  audience: string;
  painPoint: string;
  offer: string;
}

export interface ContentAsset {
  id: string;
  channel: ContentChannel;
  themeTitle: string;
  headline: string;
  hook: string;
  cta: string;
  estimatedCtr: number;
}

export interface ContentPlan {
  campaignName: string;
  assets: ContentAsset[];
}

export interface ContentPublishAction {
  assetId: string;
  channel: ContentChannel;
  toolkitSlug?: string;
  toolSlug?: string;
  successful: boolean;
  reason: string;
  cost: number;
  externalId?: string;
}

export interface ContentPublishResult {
  actions: ContentPublishAction[];
  attempted: number;
  successful: number;
  failed: number;
  totalSpend: number;
}

const channelCtrBoost: Record<ContentChannel, number> = {
  linkedin: 0.042,
  instagram: 0.039,
  email: 0.054,
  youtube: 0.031,
  blog: 0.027,
  threads: 0.038
};

function channelVerb(channel: ContentChannel): string {
  switch (channel) {
    case 'linkedin':
      return 'Turn this into a short authority post';
    case 'instagram':
      return 'Convert this into a short caption-first carousel concept';
    case 'email':
      return 'Convert this into a concise outbound email';
    case 'youtube':
      return 'Expand this into a video script hook';
    case 'blog':
      return 'Detail this as an educational article opener';
    case 'threads':
      return 'Split this into a high-retention thread';
  }
}

const CHANNEL_TOOLKIT: Partial<Record<ContentChannel, string>> = {
  linkedin: 'linkedin',
  instagram: 'instagram',
  threads: 'x'
};

const CHANNEL_TOOL_SLUG: Partial<Record<ContentChannel, string>> = {
  linkedin: 'LINKEDIN_CREATE_POST',
  instagram: 'INSTAGRAM_CREATE_POST',
  threads: 'X_CREATE_TWEET'
};

export function generateContentPlan(input: {
  campaignName: string;
  themes: ContentTheme[];
  channels: ContentChannel[];
  variantsPerTheme?: number;
}): ContentPlan {
  const variants = Math.max(1, input.variantsPerTheme ?? 2);
  const assets: ContentAsset[] = [];

  input.themes.forEach((theme, themeIndex) => {
    input.channels.forEach((channel) => {
      for (let variant = 1; variant <= variants; variant += 1) {
        const id = `${channel}-${themeIndex + 1}-${variant}`;
        const ctr = Number((channelCtrBoost[channel] + variant * 0.003 + themeIndex * 0.0015).toFixed(4));

        assets.push({
          id,
          channel,
          themeTitle: theme.title,
          headline: `${theme.title}: ${theme.offer}`,
          hook: `${theme.audience} teams struggling with ${theme.painPoint} are leaving qualified pipeline untapped.`,
          cta: `${channelVerb(channel)} and invite a 15-minute strategy review.`,
          estimatedCtr: ctr
        });
      }
    });
  });

  return {
    campaignName: input.campaignName,
    assets
  };
}

export function pickTopAssets(assets: ContentAsset[], count: number): ContentAsset[] {
  return [...assets].sort((a, b) => b.estimatedCtr - a.estimatedCtr).slice(0, Math.max(0, count));
}

export function averageCtr(assets: ContentAsset[]): number {
  if (assets.length === 0) {
    return 0;
  }

  const avg = assets.reduce((sum, asset) => sum + asset.estimatedCtr, 0) / assets.length;
  return Number(avg.toFixed(4));
}

export async function publishContentPlanReal(input: {
  tenantId: string;
  workspaceId: string;
  objectiveId?: string;
  assets: ContentAsset[];
  maxActionsPerRun?: number;
  connectedAccountByToolkit?: Record<string, string>;
}): Promise<ContentPublishResult> {
  const actions: ContentPublishAction[] = [];
  const engineId = 'content-social';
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
      monthlyCeiling: 180_000,
      currency: 'INR'
    });
  }

  const maxActions = Math.max(1, input.maxActionsPerRun ?? input.assets.length);
  const selectedAssets = input.assets.slice(0, maxActions);
  const actionCost = 25;

  for (const asset of selectedAssets) {
    const toolkitSlug = CHANNEL_TOOLKIT[asset.channel];
    const toolSlug = CHANNEL_TOOL_SLUG[asset.channel];
    if (!toolkitSlug || !toolSlug) {
      actions.push({
        assetId: asset.id,
        channel: asset.channel,
        successful: false,
        reason: `No external toolkit mapped for channel ${asset.channel}`,
        cost: 0
      });
      continue;
    }

    const budgetDecision = checkBudget(engineId, actionCost, scope);
    if (!budgetDecision.allowed) {
      actions.push({
        assetId: asset.id,
        channel: asset.channel,
        toolkitSlug,
        toolSlug,
        successful: false,
        reason: budgetDecision.reason,
        cost: 0
      });
      await recordAuditEvent({
        objectiveId: input.objectiveId ?? 'content-publish-real',
        engineId,
        tenantId: input.tenantId,
        workspaceId: input.workspaceId,
        agentId: engineId,
        action: `budget_block_${asset.channel}`,
        status: 'warning',
        riskImpact: 14
      });
      continue;
    }

    const execution = await executeToolForTenant({
      tenantId: input.tenantId,
      workspaceId: input.workspaceId,
      toolSlug,
      arguments: {
        headline: asset.headline,
        hook: asset.hook,
        cta: asset.cta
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
        note: `Publish ${asset.channel} content`
      });
    }

    actions.push({
      assetId: asset.id,
      channel: asset.channel,
      toolkitSlug,
      toolSlug,
      successful: execution.successful,
      reason: execution.successful ? 'Content published' : execution.error ?? 'Tool action failed',
      cost: execution.successful ? actionCost : 0,
      externalId:
        typeof execution.data.id === 'string'
          ? execution.data.id
          : typeof execution.data.postId === 'string'
            ? execution.data.postId
            : undefined
    });

    await recordAuditEvent({
      objectiveId: input.objectiveId ?? 'content-publish-real',
      engineId,
      tenantId: input.tenantId,
      workspaceId: input.workspaceId,
      agentId: engineId,
      action: `publish_${asset.channel}`,
      status: execution.successful ? 'success' : 'failure',
      riskImpact: execution.successful ? 4 : 20
    });
  }

  const successful = actions.filter((action) => action.successful).length;
  const failed = actions.length - successful;
  const totalSpend = actions.reduce((sum, action) => sum + action.cost, 0);

  return {
    actions,
    attempted: actions.length,
    successful,
    failed,
    totalSpend
  };
}
