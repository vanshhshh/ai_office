import assert from 'node:assert/strict';
import {
  assessCustomsRisk,
  executeLogisticsReal,
  selectVendors,
  summarizeShipmentPlan
} from '../src/service';
import { setComposioClientForTests } from '../../../../packages/composio-integration/src';
import type {
  ComposioConnectionRequestLike,
  ComposioConnectedAccountLike,
  ComposioExecuteResponseLike,
  ComposioSdkClient,
  ComposioToolkitsListLike
} from '../../../../packages/composio-integration/src';

async function testVendorSelectionAndSummary(): Promise<void> {
  const selections = selectVendors(
    [
      {
        shipmentId: 's1',
        route: 'IN-US',
        weightKg: 500,
        priority: 'expedited'
      }
    ],
    [
      {
        vendorId: 'v1',
        transitDays: 6,
        quoteCost: 12000,
        reliabilityScore: 8.5
      },
      {
        vendorId: 'v2',
        transitDays: 9,
        quoteCost: 9000,
        reliabilityScore: 7.1
      }
    ]
  );

  assert.equal(selections.length, 1);
  assert.ok(selections[0].expectedCost > 0);

  const summary = summarizeShipmentPlan(selections);
  assert.equal(summary.shipments, 1);
  assert.ok(summary.totalCost > 0);
}

async function testCustomsRiskAssessment(): Promise<void> {
  const risks = assessCustomsRisk([
    {
      shipmentId: 's1',
      route: 'IN-EU',
      weightKg: 1200,
      priority: 'expedited'
    },
    {
      shipmentId: 's2',
      route: 'IN-AE',
      weightKg: 200,
      priority: 'standard'
    }
  ]);

  assert.equal(risks.length, 2);
  assert.ok(risks.some((item) => item.status === 'review'));
  assert.ok(risks.some((item) => item.status === 'clear'));
}

function createTestClient(): ComposioSdkClient {
  return {
    tools: {
      async get(): Promise<unknown> {
        return [{ function: { name: 'SHIPPO_CREATE_SHIPMENT' } }];
      },
      async execute(): Promise<ComposioExecuteResponseLike> {
        return {
          successful: true,
          data: { id: `shipment-${Date.now()}` },
          error: null
        };
      }
    },
    toolkits: {
      async get(): Promise<ComposioToolkitsListLike> {
        return { items: [] };
      },
      async authorize(): Promise<ComposioConnectionRequestLike> {
        return { id: 'conn-auth', status: 'INITIATED' };
      }
    },
    connectedAccounts: {
      async list(): Promise<{ items: ComposioConnectedAccountLike[] }> {
        return { items: [] };
      },
      async get(connectionId: string): Promise<ComposioConnectedAccountLike> {
        return { id: connectionId, status: 'ACTIVE', toolkit: { slug: 'shippo' } };
      },
      async delete(): Promise<unknown> {
        return {};
      },
      async link(): Promise<ComposioConnectionRequestLike> {
        return { id: 'conn-link', status: 'INITIATED' };
      }
    },
    async create(): Promise<{
      sessionId: string;
      mcp: {
        url: string;
        headers: Record<string, string>;
      };
    }> {
      return {
        sessionId: 'session',
        mcp: {
          url: 'https://mcp.example/session',
          headers: {}
        }
      };
    }
  };
}

async function testTradeLogisticsRealExecution(): Promise<void> {
  setComposioClientForTests(createTestClient());
  const result = await executeLogisticsReal({
    tenantId: 'tenant-a',
    workspaceId: 'workspace-logistics',
    shipments: [
      {
        shipmentId: 's1',
        route: 'IN-US',
        weightKg: 500,
        priority: 'expedited'
      }
    ],
    quotes: [
      {
        vendorId: 'v1',
        transitDays: 6,
        quoteCost: 12000,
        reliabilityScore: 8.5
      }
    ],
    connectedAccountByToolkit: {
      shippo: 'conn-shippo',
      slack: 'conn-slack'
    }
  });

  assert.ok(result.attempted >= 2);
  assert.ok(result.realActions >= 1);
  setComposioClientForTests(undefined);
}

async function run(): Promise<void> {
  await testVendorSelectionAndSummary();
  await testCustomsRiskAssessment();
  await testTradeLogisticsRealExecution();
  console.log('trade-logistics tests passed');
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
