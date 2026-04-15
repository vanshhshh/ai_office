import assert from 'node:assert/strict';
import {
  setComposioClientForTests,
  type ComposioSdkClient
} from '../../../packages/composio-integration/src';
import { runSeoOptimizationReal } from '../../marketing-growth-engine/seo-optimization/src/service';
import { getObjectiveTimelineScoped } from '../../intelligence-evolution-core/knowledge-graph/src/service';

function uniqueId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2, 7)}`;
}

function testComposioClient(): ComposioSdkClient {
  return {
    tools: {
      async get(): Promise<unknown> {
        return [{ function: { name: 'TEST_TOOL' } }];
      },
      async execute(): Promise<{
        successful: boolean;
        data: Record<string, unknown>;
        error: string | null;
      }> {
        return {
          successful: true,
          data: {
            id: 'blocked-path-id'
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
        return {
          items: [{ id: 'conn-slack', status: 'ACTIVE', toolkit: { slug: 'slack' } }]
        };
      },
      async get() {
        return { id: 'conn-slack', status: 'ACTIVE' };
      },
      async delete() {
        return {};
      },
      async link() {
        return { id: 'conn-slack', status: 'INITIATED' };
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

async function testMissingToolkitBlocksAndWritesKnowledgeGraph(): Promise<void> {
  const tenantId = uniqueId('tenant-blocked');
  const workspaceId = uniqueId('workspace-blocked');
  const objectiveId = uniqueId('objective-blocked');

  setComposioClientForTests(testComposioClient());
  const result = await runSeoOptimizationReal({
    tenantId,
    workspaceId,
    objectiveId,
    topic: 'autonomous b2b seo',
    market: 'us',
    monthlyContentPieces: 8,
    domainAuthority: 44,
    conversionRate: 0.025,
    connectedAccountByToolkit: {
      slack: 'conn-slack'
    }
  });

  assert.equal(result.attempted, 0);
  assert.equal(result.failedActions, 1);

  const timeline = getObjectiveTimelineScoped(objectiveId, {
    tenantId,
    workspaceId,
    agentId: 'seo-optimization'
  });
  assert.ok(timeline.decisions.length >= 1);
  assert.ok(
    timeline.outcomes.some((outcome) =>
      outcome.note === 'connection_health_paused_blocked'
    )
  );

  setComposioClientForTests(undefined);
}

async function run(): Promise<void> {
  await testMissingToolkitBlocksAndWritesKnowledgeGraph();
  console.log('autonomy blocking integration tests passed');
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
