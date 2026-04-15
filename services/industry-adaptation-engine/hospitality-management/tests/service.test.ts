import assert from 'node:assert/strict';
import {
  executeHospitalityReservationsReal,
  forecastRevenue,
  optimizeRoomPricing,
  planGuestFollowUps
} from '../src/service';
import { setComposioClientForTests } from '../../../../packages/composio-integration/src';
import type {
  ComposioConnectionRequestLike,
  ComposioConnectedAccountLike,
  ComposioExecuteResponseLike,
  ComposioSdkClient,
  ComposioToolkitsListLike
} from '../../../../packages/composio-integration/src';

async function testPricingAndRevenueForecast(): Promise<void> {
  const pricing = optimizeRoomPricing({
    baseRate: 4000,
    forecast: [
      {
        day: 'Fri',
        occupancyPct: 82,
        eventsMultiplier: 1.2
      },
      {
        day: 'Sat',
        occupancyPct: 90,
        eventsMultiplier: 1.3
      }
    ]
  });

  assert.equal(pricing.length, 2);
  assert.ok(pricing.every((day) => day.roomRate >= 2500));

  const revenue = forecastRevenue(pricing, 80);
  assert.ok(revenue > 0);
}

async function testGuestFollowUps(): Promise<void> {
  const tasks = planGuestFollowUps([
    {
      guestId: 'g1',
      stayType: 'business',
      satisfactionScore: 78
    },
    {
      guestId: 'g2',
      stayType: 'leisure',
      satisfactionScore: 90
    }
  ]);

  assert.equal(tasks.length, 1);
  assert.equal(tasks[0].guestId, 'g1');
}

function createTestClient(): ComposioSdkClient {
  return {
    tools: {
      async get(): Promise<unknown> {
        return [{ function: { name: 'GOOGLECALENDAR_CREATE_EVENT' } }];
      },
      async execute(): Promise<ComposioExecuteResponseLike> {
        return {
          successful: true,
          data: { id: `reservation-${Date.now()}` },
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
        return { id: connectionId, status: 'ACTIVE', toolkit: { slug: 'google_calendar' } };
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

async function testHospitalityRealExecution(): Promise<void> {
  setComposioClientForTests(createTestClient());
  const result = await executeHospitalityReservationsReal({
    tenantId: 'tenant-a',
    workspaceId: 'workspace-hospitality',
    baseRate: 4000,
    forecast: [
      {
        day: 'Fri',
        occupancyPct: 82,
        eventsMultiplier: 1.2
      },
      {
        day: 'Sat',
        occupancyPct: 90,
        eventsMultiplier: 1.3
      }
    ],
    guests: [
      {
        guestId: 'g1',
        stayType: 'business',
        satisfactionScore: 78
      }
    ],
    roomCount: 80,
    connectedAccountByToolkit: {
      cloudbeds: 'conn-cloudbeds'
    }
  });

  assert.ok(result.attempted >= 1);
  assert.ok(result.realActions >= 1);
  setComposioClientForTests(undefined);
}

async function run(): Promise<void> {
  await testPricingAndRevenueForecast();
  await testGuestFollowUps();
  await testHospitalityRealExecution();
  console.log('hospitality-management tests passed');
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
