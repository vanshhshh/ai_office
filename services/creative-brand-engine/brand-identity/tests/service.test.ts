import assert from 'node:assert/strict';
import {
  auditBrandIdentityReal,
  createBrandBlueprint,
  evaluateBrandConsistency
} from '../src/service';
import { setComposioClientForTests } from '../../../../packages/composio-integration/src';
import type {
  ComposioConnectionRequestLike,
  ComposioConnectedAccountLike,
  ComposioExecuteResponseLike,
  ComposioSdkClient,
  ComposioToolkitsListLike
} from '../../../../packages/composio-integration/src';

async function testBlueprintCreation(): Promise<void> {
  const blueprint = createBrandBlueprint({
    brandName: 'Stuly AI',
    audience: 'enterprise operators',
    differentiator: 'autonomous execution with governance'
  });

  assert.ok(blueprint.positioning.includes('Stuly AI'));
  assert.equal(blueprint.tone.length > 0, true);
}

async function testBrandConsistencyEvaluation(): Promise<void> {
  const blueprint = createBrandBlueprint({
    brandName: 'Stuly AI',
    audience: 'enterprise operators',
    differentiator: 'autonomous execution with governance'
  });

  const report = evaluateBrandConsistency(blueprint, [
    {
      id: 'asset-1',
      title: 'Landing hero',
      body: 'A clear and practical rollout guide for enterprise teams.'
    },
    {
      id: 'asset-2',
      title: 'Ad copy',
      body: 'An instant guaranteed success package for fast growth.'
    }
  ]);

  assert.ok(report.score < 100);
  assert.equal(report.violations.length > 0, true);
}

function createTestClient(): ComposioSdkClient {
  return {
    tools: {
      async get(): Promise<unknown> {
        return [{ function: { name: 'NOTION_SEARCH_PAGES' } }];
      },
      async execute(): Promise<ComposioExecuteResponseLike> {
        return {
          successful: true,
          data: { id: 'notion-search-1' },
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
        return { id: connectionId, status: 'ACTIVE', toolkit: { slug: 'notion' } };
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

async function testBrandIdentityRealAuditExecution(): Promise<void> {
  setComposioClientForTests(createTestClient());
  const blueprint = createBrandBlueprint({
    brandName: 'Stuly AI',
    audience: 'enterprise operators',
    differentiator: 'autonomous execution with governance'
  });

  const result = await auditBrandIdentityReal({
    tenantId: 'tenant-a',
    workspaceId: 'workspace-brand',
    blueprint,
    assets: [
      {
        id: 'asset-1',
        title: 'Landing page',
        body: 'Clear practical message with governance-first execution.'
      }
    ],
    connectedAccountByToolkit: {
      notion: 'conn-notion'
    }
  });

  assert.equal(result.attempted, 1);
  assert.ok(result.realActions >= 1);
  setComposioClientForTests(undefined);
}

async function run(): Promise<void> {
  await testBlueprintCreation();
  await testBrandConsistencyEvaluation();
  await testBrandIdentityRealAuditExecution();
  console.log('brand-identity tests passed');
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
