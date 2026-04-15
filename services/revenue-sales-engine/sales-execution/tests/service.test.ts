import assert from 'node:assert/strict';
import {
  setComposioClientForTests,
  type ComposioSdkClient
} from '../../../../packages/composio-integration/src';
import {
  createOpportunities,
  forecastRevenue,
  runSalesCycleReal,
  runSalesCycle
} from '../src/service';

const responses = [
  {
    leadId: 'lead-1',
    opened: true,
    replied: true,
    meetingBooked: true,
    channel: 'email' as const
  },
  {
    leadId: 'lead-2',
    opened: true,
    replied: true,
    meetingBooked: false,
    channel: 'linkedin' as const
  },
  {
    leadId: 'lead-3',
    opened: true,
    replied: false,
    meetingBooked: false,
    channel: 'email' as const
  }
];

function testComposioClient(): ComposioSdkClient {
  return {
    tools: {
      async get(): Promise<unknown> {
        return [{ function: { name: 'HUBSPOT_CREATE_DEAL' } }];
      },
      async execute(): Promise<{
        successful: boolean;
        data: Record<string, unknown>;
        error: string | null;
      }> {
        return {
          successful: true,
          data: {
            id: 'ext-1'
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

async function testOpportunityCreation(): Promise<void> {
  const opportunities = createOpportunities(responses, {
    baseDealValue: 100_000
  });

  assert.equal(opportunities.length, 2);
  assert.ok(opportunities.every((opportunity) => opportunity.winProbability > 0));
}

async function testSalesCycleOutputsConsistentMetrics(): Promise<void> {
  const cycle = runSalesCycle(responses, {
    baseDealValue: 90_000
  });

  assert.ok(cycle.forecastRevenue >= 0);
  assert.equal(cycle.closedRevenue, cycle.wonDeals.reduce((sum, deal) => sum + deal.value, 0));
  assert.ok(cycle.winRate >= 0 && cycle.winRate <= 100);
  assert.ok(forecastRevenue(cycle.opportunities) >= 0);
}

async function testSalesCycleRealPath(): Promise<void> {
  setComposioClientForTests(testComposioClient());
  const cycle = await runSalesCycleReal({
    tenantId: 'tenant-a',
    workspaceId: 'workspace-1',
    responses,
    baseDealValue: 95_000,
    maxActionsPerRun: 3
  });

  assert.equal(cycle.attempted, 3);
  assert.equal(cycle.successfulActions, 3);
  assert.ok(cycle.totalSpend > 0);
  setComposioClientForTests(undefined);
}

async function run(): Promise<void> {
  await testOpportunityCreation();
  await testSalesCycleOutputsConsistentMetrics();
  await testSalesCycleRealPath();
  console.log('sales-execution tests passed');
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
