import assert from 'node:assert/strict';
import {
  setComposioClientForTests,
  type ComposioSdkClient
} from '../../../../packages/composio-integration/src';
import {
  allocateBudget,
  launchCampaignReal,
  launchCampaign,
  optimizeBudgetMix
} from '../src/service';

function sumBudgets(items: { budget: number }[]): number {
  return Number(items.reduce((sum, item) => sum + item.budget, 0).toFixed(2));
}

function testComposioClient(): ComposioSdkClient {
  return {
    tools: {
      async get(): Promise<unknown> {
        return [{ function: { name: 'GOOGLEADS_CREATE_CAMPAIGN' } }];
      },
      async execute(): Promise<{
        successful: boolean;
        data: Record<string, unknown>;
        error: string | null;
      }> {
        return {
          successful: true,
          data: {
            campaignId: 'cmp-1'
          },
          error: null
        };
      }
    },
    toolkits: {
      async get(): Promise<unknown> {
        return { items: [] };
      },
      async authorize() {
        return {
          id: 'conn-1',
          status: 'INITIATED'
        };
      }
    },
    connectedAccounts: {
      async list() {
        return { items: [] };
      },
      async get() {
        return { id: 'conn-1', status: 'ACTIVE' };
      },
      async delete() {
        return {};
      },
      async link() {
        return { id: 'conn-1', status: 'INITIATED' };
      }
    },
    async create() {
      return {
        sessionId: 'session-1',
        mcp: {
          url: 'https://mcp.example',
          headers: {}
        }
      };
    }
  };
}

async function testBudgetAllocation(): Promise<void> {
  const allocations = allocateBudget(120_000, {
    google: 0.5,
    meta: 0.3,
    linkedin: 0.2
  });

  assert.equal(allocations.length, 3);
  const total = sumBudgets(allocations);
  assert.ok(Math.abs(total - 120_000) <= 0.1);
}

async function testCampaignLaunchAndOptimization(): Promise<void> {
  const campaign = launchCampaign({
    name: 'Q4 Lead Campaign',
    totalBudget: 90_000,
    objective: 'lead_generation',
    creativeQuality: 1.1,
    landingPageConversionRate: 0.05,
    averageDealValue: 85_000
  });

  assert.equal(campaign.channelPerformance.length, 3);
  assert.ok(campaign.totalClicks > 0);
  assert.ok(campaign.totalConversions >= 0);
  assert.ok(campaign.cpl >= 0);

  const optimization = optimizeBudgetMix(campaign, 8_000);
  const optimizedTotal = sumBudgets(optimization.recommendedAllocations);
  assert.ok(Math.abs(optimizedTotal - campaign.totalSpend) <= 0.5);
  assert.ok(optimization.note.length > 0);
}

async function testRealCampaignLaunchPath(): Promise<void> {
  setComposioClientForTests(testComposioClient());
  const launched = await launchCampaignReal({
    tenantId: 'tenant-a',
    workspaceId: 'workspace-1',
    campaign: {
      name: 'Q4 Lead Campaign',
      totalBudget: 50_000,
      objective: 'lead_generation',
      creativeQuality: 1.05,
      landingPageConversionRate: 0.04,
      averageDealValue: 65_000
    },
    maxChannelsPerRun: 2
  });

  assert.equal(launched.attempted, 2);
  assert.equal(launched.successful, 2);
  assert.ok(launched.totalCommittedSpend > 0);
  setComposioClientForTests(undefined);
}

async function run(): Promise<void> {
  await testBudgetAllocation();
  await testCampaignLaunchAndOptimization();
  await testRealCampaignLaunchPath();
  console.log('paid-ads tests passed');
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
