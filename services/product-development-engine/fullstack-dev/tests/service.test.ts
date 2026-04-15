import assert from 'node:assert/strict';
import {
  assessDeliveryRisk,
  executeFullstackAutonomyReal,
  generateBuildArtifacts,
  planSprint
} from '../src/service';
import { setComposioClientForTests } from '../../../../packages/composio-integration/src';
import type {
  ComposioConnectionRequestLike,
  ComposioConnectedAccountLike,
  ComposioExecuteResponseLike,
  ComposioSdkClient,
  ComposioToolkitsListLike
} from '../../../../packages/composio-integration/src';

const features = [
  {
    id: 'f-1',
    name: 'Auth API hardening',
    component: 'backend' as const,
    storyPoints: 5,
    priority: 9,
    securityCritical: true
  },
  {
    id: 'f-2',
    name: 'Dashboard redesign',
    component: 'frontend' as const,
    storyPoints: 8,
    priority: 7,
    securityCritical: false
  },
  {
    id: 'f-3',
    name: 'Audit trail endpoint',
    component: 'api' as const,
    storyPoints: 3,
    priority: 8,
    securityCritical: true
  },
  {
    id: 'f-4',
    name: 'Secrets migration',
    component: 'infra' as const,
    storyPoints: 5,
    priority: 8,
    securityCritical: true
  }
];

async function testSprintPlanningAndArtifacts(): Promise<void> {
  const plan = planSprint(features, 13);
  assert.ok(plan.usedCapacity <= 13);
  assert.ok(plan.selectedFeatures.length > 0);
  assert.ok(plan.spilloverFeatures.length > 0);

  const artifacts = generateBuildArtifacts(plan);
  assert.equal(artifacts.length, plan.selectedFeatures.length);
  assert.ok(artifacts.every((artifact) => artifact.version.startsWith('1.')));
}

async function testRiskAssessment(): Promise<void> {
  const plan = planSprint(features, 10);
  const risk = assessDeliveryRisk(plan);
  assert.ok(risk.score >= 0);
  assert.ok(['low', 'medium', 'high'].includes(risk.status));
  assert.ok(Array.isArray(risk.reasons));
}

function createTestClient(): ComposioSdkClient {
  return {
    tools: {
      async get(): Promise<unknown> {
        return [
          {
            function: {
              name: 'GITHUB_CREATE_REPOSITORY'
            }
          }
        ];
      },
      async execute(): Promise<ComposioExecuteResponseLike> {
        return {
          successful: true,
          data: {
            id: `ext-${Date.now()}`
          },
          error: null
        };
      }
    },
    toolkits: {
      async get(): Promise<ComposioToolkitsListLike> {
        return {
          items: []
        };
      },
      async authorize(): Promise<ComposioConnectionRequestLike> {
        return {
          id: 'conn-auth',
          status: 'INITIATED'
        };
      }
    },
    connectedAccounts: {
      async list(): Promise<{ items: ComposioConnectedAccountLike[] }> {
        return {
          items: []
        };
      },
      async get(connectionId: string): Promise<ComposioConnectedAccountLike> {
        return {
          id: connectionId,
          status: 'ACTIVE',
          toolkit: {
            slug: 'github'
          }
        };
      },
      async delete(): Promise<unknown> {
        return {};
      },
      async link(): Promise<ComposioConnectionRequestLike> {
        return {
          id: 'conn-link',
          status: 'INITIATED'
        };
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

async function testAutonomyRealExecutionUsesComposio(): Promise<void> {
  setComposioClientForTests(createTestClient());
  const result = await executeFullstackAutonomyReal({
    tenantId: 'tenant-a',
    workspaceId: 'workspace-dev',
    repositoryName: 'autonomous-dev-repo',
    features,
    capacity: 10,
    maxActionsPerRun: 3,
    connectedAccountByToolkit: {
      github: 'conn-github',
      linear: 'conn-linear',
      vercel: 'conn-vercel'
    }
  });

  assert.ok(result.attempted > 0);
  assert.ok(result.realActions > 0);
  setComposioClientForTests(undefined);
}

async function testAutonomyPausesWithoutCriticalConnections(): Promise<void> {
  const result = await executeFullstackAutonomyReal({
    tenantId: 'tenant-no-conn',
    workspaceId: 'workspace-dev',
    repositoryName: 'autonomous-repo',
    features,
    capacity: 8,
    maxActionsPerRun: 2
  });

  assert.equal(result.attempted, 0);
  assert.equal(result.fallbackActions, 0);
  assert.ok(result.failedActions >= 1);
}

async function run(): Promise<void> {
  await testSprintPlanningAndArtifacts();
  await testRiskAssessment();
  await testAutonomyRealExecutionUsesComposio();
  await testAutonomyPausesWithoutCriticalConnections();
  console.log('fullstack-dev tests passed');
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
