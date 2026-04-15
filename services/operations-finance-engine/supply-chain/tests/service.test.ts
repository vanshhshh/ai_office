import assert from 'node:assert/strict';
import {
  evaluateInventoryRisk,
  recommendPurchases,
  syncSupplyChainReal,
  summarizeProcurement
} from '../src/service';
import { setComposioClientForTests } from '../../../../packages/composio-integration/src';
import type {
  ComposioConnectionRequestLike,
  ComposioConnectedAccountLike,
  ComposioExecuteResponseLike,
  ComposioSdkClient,
  ComposioToolkitsListLike
} from '../../../../packages/composio-integration/src';

async function testInventoryRiskEvaluation(): Promise<void> {
  const risk = evaluateInventoryRisk([
    {
      sku: 'sku-critical',
      name: 'Critical Node',
      currentStock: 6,
      reorderPoint: 12,
      leadTimeDays: 10,
      monthlyDemand: 45
    },
    {
      sku: 'sku-stable',
      name: 'Stable Router',
      currentStock: 90,
      reorderPoint: 20,
      leadTimeDays: 12,
      monthlyDemand: 30
    }
  ]);

  const critical = risk.find((item) => item.sku === 'sku-critical');
  const stable = risk.find((item) => item.sku === 'sku-stable');

  assert.ok(critical);
  assert.ok(stable);
  assert.equal(critical?.risk, 'high');
  assert.equal(stable?.risk, 'low');
}

async function testPurchaseRecommendationsAndSummary(): Promise<void> {
  const recommendations = recommendPurchases({
    items: [
      {
        sku: 'sku-1',
        name: 'Edge Sensor',
        currentStock: 5,
        reorderPoint: 14,
        leadTimeDays: 12,
        monthlyDemand: 25
      },
      {
        sku: 'sku-2',
        name: 'Battery Pack',
        currentStock: 50,
        reorderPoint: 20,
        leadTimeDays: 7,
        monthlyDemand: 15
      }
    ],
    vendors: [
      {
        vendorId: 'vendor-fast',
        name: 'Fast Supply',
        unitCost: 110,
        reliabilityScore: 8.2,
        leadTimeDays: 9
      },
      {
        vendorId: 'vendor-budget',
        name: 'Budget Supply',
        unitCost: 95,
        reliabilityScore: 6.5,
        leadTimeDays: 11
      }
    ]
  });

  assert.equal(recommendations.length, 1);
  assert.equal(recommendations[0].sku, 'sku-1');
  assert.ok(recommendations[0].expectedCost > 0);

  const summary = summarizeProcurement(recommendations);
  assert.equal(summary.orders, 1);
  assert.equal(summary.totalExpectedCost, recommendations[0].expectedCost);
}

function createTestClient(): ComposioSdkClient {
  return {
    tools: {
      async get(): Promise<unknown> {
        return [{ function: { name: 'GOOGLESHEETS_UPDATE_ROW' } }];
      },
      async execute(): Promise<ComposioExecuteResponseLike> {
        return {
          successful: true,
          data: { id: `sync-${Date.now()}` },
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
        return { id: connectionId, status: 'ACTIVE', toolkit: { slug: 'google_sheets' } };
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

async function testSupplyChainRealExecution(): Promise<void> {
  setComposioClientForTests(createTestClient());
  const result = await syncSupplyChainReal({
    tenantId: 'tenant-a',
    workspaceId: 'workspace-supply',
    items: [
      {
        sku: 'sku-1',
        name: 'Edge Sensor',
        currentStock: 5,
        reorderPoint: 14,
        leadTimeDays: 12,
        monthlyDemand: 25
      }
    ],
    vendors: [
      {
        vendorId: 'vendor-fast',
        name: 'Fast Supply',
        unitCost: 110,
        reliabilityScore: 8.2,
        leadTimeDays: 9
      }
    ],
    connectedAccountByToolkit: {
      shopify: 'conn-shopify',
      quickbooks: 'conn-qb'
    }
  });

  assert.ok(result.attempted >= 2);
  assert.ok(result.realActions >= 1);
  setComposioClientForTests(undefined);
}

async function run(): Promise<void> {
  await testInventoryRiskEvaluation();
  await testPurchaseRecommendationsAndSummary();
  await testSupplyChainRealExecution();
  console.log('supply-chain tests passed');
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
