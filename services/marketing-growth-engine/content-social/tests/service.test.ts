import assert from 'node:assert/strict';
import {
  setComposioClientForTests,
  type ComposioSdkClient
} from '../../../../packages/composio-integration/src';
import {
  averageCtr,
  generateContentPlan,
  publishContentPlanReal,
  pickTopAssets
} from '../src/service';

function testComposioClient(): ComposioSdkClient {
  return {
    tools: {
      async get(): Promise<unknown> {
        return [{ function: { name: 'LINKEDIN_CREATE_POST' } }];
      },
      async execute(): Promise<{
        successful: boolean;
        data: Record<string, unknown>;
        error: string | null;
      }> {
        return {
          successful: true,
          data: {
            postId: 'post-1'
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

async function testPlanGeneration(): Promise<void> {
  const plan = generateContentPlan({
    campaignName: 'Q3 Growth Push',
    themes: [
      {
        title: 'Fix lead quality drift',
        audience: 'B2B founders',
        painPoint: 'weak SQL conversion',
        offer: 'pipeline diagnostics'
      },
      {
        title: 'Scale outbound without spam',
        audience: 'revops teams',
        painPoint: 'reply drop-off',
        offer: 'sequencing framework'
      }
    ],
    channels: ['linkedin', 'email', 'blog'],
    variantsPerTheme: 2
  });

  assert.equal(plan.campaignName, 'Q3 Growth Push');
  assert.equal(plan.assets.length, 2 * 3 * 2);
}

async function testTopAssetSelectionAndAverage(): Promise<void> {
  const plan = generateContentPlan({
    campaignName: 'Retention Campaign',
    themes: [
      {
        title: 'Retention playbook',
        audience: 'SaaS teams',
        painPoint: 'churn spikes',
        offer: 'retention sprint'
      }
    ],
    channels: ['linkedin', 'email', 'threads'],
    variantsPerTheme: 3
  });

  const top = pickTopAssets(plan.assets, 2);
  assert.equal(top.length, 2);
  assert.ok(top[0].estimatedCtr >= top[1].estimatedCtr);

  const avg = averageCtr(top);
  assert.ok(avg > 0);
}

async function testRealContentPublishPath(): Promise<void> {
  setComposioClientForTests(testComposioClient());
  const plan = generateContentPlan({
    campaignName: 'Social Launch',
    themes: [
      {
        title: 'Demand capture',
        audience: 'B2B founders',
        painPoint: 'slow pipeline',
        offer: 'campaign sprint'
      }
    ],
    channels: ['linkedin', 'instagram', 'threads'],
    variantsPerTheme: 1
  });

  const published = await publishContentPlanReal({
    tenantId: 'tenant-a',
    workspaceId: 'workspace-1',
    assets: plan.assets,
    maxActionsPerRun: 3
  });

  assert.equal(published.attempted, 3);
  assert.equal(published.successful, 3);
  assert.ok(published.totalSpend > 0);
  setComposioClientForTests(undefined);
}

async function run(): Promise<void> {
  await testPlanGeneration();
  await testTopAssetSelectionAndAverage();
  await testRealContentPublishPath();
  console.log('content-social tests passed');
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
