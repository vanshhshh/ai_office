import assert from 'node:assert/strict';
import {
  setComposioClientForTests,
  type ComposioSdkClient
} from '../../../../packages/composio-integration/src';
import {
  enrichAndPushLeadsReal,
  enrichAndScoreLeads,
  generateLeadsFromSources,
  qualifyLeads,
  summarizeLeadQuality
} from '../src/service';

function testComposioClient(): ComposioSdkClient {
  return {
    tools: {
      async get(): Promise<unknown> {
        return [{ function: { name: 'HUBSPOT_CREATE_CONTACT' } }];
      },
      async execute(): Promise<{
        successful: boolean;
        data: Record<string, unknown>;
        error: string | null;
      }> {
        return {
          successful: true,
          data: {
            synced: true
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

async function testLeadGenerationAndScoring(): Promise<void> {
  const rawLeads = generateLeadsFromSources([
    {
      source: 'paid_ads',
      volume: 8,
      industry: 'SaaS',
      geography: 'India'
    },
    {
      source: 'seo',
      volume: 4,
      industry: 'SaaS',
      geography: 'India'
    }
  ]);

  assert.equal(rawLeads.length, 12);

  const scored = enrichAndScoreLeads(rawLeads, {
    targetIndustries: ['SaaS'],
    buyerRoles: ['Founder', 'CEO', 'VP Growth'],
    minEmployees: 10,
    maxEmployees: 1200
  });

  assert.equal(scored.length, 12);
  assert.ok(scored.every((lead) => lead.totalScore >= 0 && lead.totalScore <= 100));
}

async function testQualificationAndSummary(): Promise<void> {
  const rawLeads = generateLeadsFromSources([
    {
      source: 'referral',
      volume: 10,
      industry: 'Fintech',
      geography: 'India'
    }
  ]);

  const scored = enrichAndScoreLeads(rawLeads, {
    targetIndustries: ['Fintech', 'SaaS'],
    buyerRoles: ['Founder', 'CEO'],
    minEmployees: 8,
    maxEmployees: 900
  });

  const qualified = qualifyLeads(scored, 70);
  const summary = summarizeLeadQuality(scored, qualified);

  assert.equal(summary.totalLeads, scored.length);
  assert.equal(summary.qualifiedLeads, qualified.length);
  assert.ok(summary.qualificationRate >= 0 && summary.qualificationRate <= 100);
}

async function testRealLeadSyncPath(): Promise<void> {
  setComposioClientForTests(testComposioClient());
  const leads = generateLeadsFromSources([
    {
      source: 'paid_ads',
      volume: 4,
      industry: 'SaaS',
      geography: 'India'
    }
  ]);

  const synced = await enrichAndPushLeadsReal({
    tenantId: 'tenant-a',
    workspaceId: 'workspace-1',
    leads,
    icp: {
      targetIndustries: ['SaaS'],
      buyerRoles: ['Founder', 'CEO', 'VP Growth'],
      minEmployees: 8,
      maxEmployees: 1_200
    },
    maxActionsPerRun: 2
  });

  assert.equal(synced.attempted, 2);
  assert.equal(synced.successful, 2);
  assert.ok(synced.totalSpend > 0);
  setComposioClientForTests(undefined);
}

async function run(): Promise<void> {
  await testLeadGenerationAndScoring();
  await testQualificationAndSummary();
  await testRealLeadSyncPath();
  console.log('lead-intelligence tests passed');
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
