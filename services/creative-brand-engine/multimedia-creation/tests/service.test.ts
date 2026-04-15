import assert from 'node:assert/strict';
import {
  estimateProduction,
  publishMultimediaAssetsReal,
  runProductionPipeline
} from '../src/service';
import { setComposioClientForTests } from '../../../../packages/composio-integration/src';
import type {
  ComposioConnectionRequestLike,
  ComposioConnectedAccountLike,
  ComposioExecuteResponseLike,
  ComposioSdkClient,
  ComposioToolkitsListLike
} from '../../../../packages/composio-integration/src';

const briefs = [
  {
    id: 'brief-1',
    type: 'video' as const,
    objective: 'launch video',
    priority: 2,
    durationSec: 45
  },
  {
    id: 'brief-2',
    type: 'image' as const,
    objective: 'social creative',
    priority: 1
  }
];

async function testProductionEstimation(): Promise<void> {
  const estimate = estimateProduction(briefs, 2000);
  assert.ok(estimate.estimatedHours > 0);
  assert.ok(estimate.estimatedCost > 0);
}

async function testProductionPipeline(): Promise<void> {
  const result = runProductionPipeline(briefs);
  assert.equal(result.assets.length, briefs.length);
  assert.ok(result.estimatedCost > 0);
  assert.equal(result.assets[0].version.startsWith('1.'), true);
}

function createTestClient(): ComposioSdkClient {
  return {
    tools: {
      async get(): Promise<unknown> {
        return [{ function: { name: 'GOOGLEDRIVE_UPLOAD_FILE' } }];
      },
      async execute(): Promise<ComposioExecuteResponseLike> {
        return {
          successful: true,
          data: { id: `asset-${Date.now()}` },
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
        return { id: connectionId, status: 'ACTIVE', toolkit: { slug: 'google_drive' } };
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

async function testMultimediaRealExecution(): Promise<void> {
  setComposioClientForTests(createTestClient());
  const result = await publishMultimediaAssetsReal({
    tenantId: 'tenant-a',
    workspaceId: 'workspace-creative',
    briefs,
    maxAssetsPerRun: 1,
    connectedAccountByToolkit: {
      google_drive: 'conn-drive',
      notion: 'conn-notion'
    }
  });
  assert.equal(result.attempted, 2);
  assert.ok(result.realActions >= 1);
  setComposioClientForTests(undefined);
}

async function run(): Promise<void> {
  await testProductionEstimation();
  await testProductionPipeline();
  await testMultimediaRealExecution();
  console.log('multimedia-creation tests passed');
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
