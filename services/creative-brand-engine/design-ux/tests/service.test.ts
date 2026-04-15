import assert from 'node:assert/strict';
import {
  evaluateUxHeuristics,
  generateDesignTokens,
  generateWireframes,
  publishDesignOpsReal
} from '../src/service';
import { setComposioClientForTests } from '../../../../packages/composio-integration/src';
import type {
  ComposioConnectionRequestLike,
  ComposioConnectedAccountLike,
  ComposioExecuteResponseLike,
  ComposioSdkClient,
  ComposioToolkitsListLike
} from '../../../../packages/composio-integration/src';

async function testWireframesAndTokens(): Promise<void> {
  const wireframes = generateWireframes([
    {
      id: 'screen-1',
      name: 'Dashboard',
      objective: 'show KPI state',
      complexity: 'medium'
    }
  ]);

  assert.equal(wireframes.length, 1);
  assert.equal(wireframes[0].keyComponents.length >= 3, true);

  const tokens = generateDesignTokens({
    visualDirection: 'enterprise'
  });
  assert.equal(tokens.fontHeading.length > 0, true);
  assert.equal(tokens.spacingScale.length > 0, true);
}

async function testUxHeuristicScore(): Promise<void> {
  const score = evaluateUxHeuristics({
    screens: [
      {
        id: 'screen-1',
        name: 'Dashboard',
        objective: 'monitor performance',
        complexity: 'high'
      },
      {
        id: 'screen-2',
        name: 'Agent Detail',
        objective: 'inspect decisions',
        complexity: 'medium'
      }
    ],
    hasUserResearch: false,
    hasAccessibilityAudit: true
  });

  assert.ok(score.score >= 0 && score.score <= 100);
  assert.equal(score.notes.length > 0, true);
}

function createTestClient(): ComposioSdkClient {
  return {
    tools: {
      async get(): Promise<unknown> {
        return [{ function: { name: 'FIGMA_CREATE_OR_UPDATE_FILE' } }];
      },
      async execute(): Promise<ComposioExecuteResponseLike> {
        return {
          successful: true,
          data: { id: `figma-${Date.now()}` },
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
        return { id: connectionId, status: 'ACTIVE', toolkit: { slug: 'figma' } };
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

async function testDesignOpsRealExecution(): Promise<void> {
  setComposioClientForTests(createTestClient());
  const result = await publishDesignOpsReal({
    tenantId: 'tenant-a',
    workspaceId: 'workspace-ux',
    screens: [
      {
        id: 'screen-1',
        name: 'Dashboard',
        objective: 'show KPI state',
        complexity: 'medium'
      }
    ],
    visualDirection: 'enterprise',
    hasUserResearch: true,
    hasAccessibilityAudit: true,
    connectedAccountByToolkit: {
      figma: 'conn-figma',
      notion: 'conn-notion'
    }
  });

  assert.equal(result.attempted, 2);
  assert.ok(result.realActions >= 1);
  setComposioClientForTests(undefined);
}

async function run(): Promise<void> {
  await testWireframesAndTokens();
  await testUxHeuristicScore();
  await testDesignOpsRealExecution();
  console.log('design-ux tests passed');
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
