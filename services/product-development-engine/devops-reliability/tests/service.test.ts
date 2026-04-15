import assert from 'node:assert/strict';
import {
  deployRelease,
  evaluateSloHealth,
  reliabilityScore,
  runReliabilityAutomationReal
} from '../src/service';
import { setComposioClientForTests } from '../../../../packages/composio-integration/src';
import type {
  ComposioConnectionRequestLike,
  ComposioConnectedAccountLike,
  ComposioExecuteResponseLike,
  ComposioSdkClient,
  ComposioToolkitsListLike
} from '../../../../packages/composio-integration/src';

async function testDeploymentResultInvariants(): Promise<void> {
  const result = deployRelease([
    {
      artifactId: 'artifact-auth-1',
      serviceName: 'auth-service',
      version: '1.2.1',
      canaryPct: 10
    },
    {
      artifactId: 'artifact-api-1',
      serviceName: 'api-service',
      version: '1.4.0',
      canaryPct: 10
    }
  ]);

  assert.ok(result.releaseId.length > 0);
  assert.equal(result.deployedArtifacts.length, 2);
  assert.ok(result.canaryErrorRate >= 0);
  assert.ok(['success', 'degraded', 'rolled_back'].includes(result.status));
  assert.equal(result.status === 'rolled_back', result.rollbackTriggered);
}

async function testSloEvaluationAndScore(): Promise<void> {
  const health = evaluateSloHealth(
    [
      {
        serviceName: 'auth-service',
        availabilityTarget: 99.9,
        latencyP95TargetMs: 220
      },
      {
        serviceName: 'api-service',
        availabilityTarget: 99.5,
        latencyP95TargetMs: 280
      }
    ],
    [
      {
        serviceName: 'auth-service',
        availability: 99.95,
        latencyP95Ms: 210,
        errorRate: 0.01
      },
      {
        serviceName: 'api-service',
        availability: 99.1,
        latencyP95Ms: 310,
        errorRate: 0.04
      }
    ]
  );

  assert.equal(health.length, 2);
  assert.equal(health[0].healthy, true);
  assert.equal(health[1].healthy, false);
  assert.ok(health[1].breaches.length >= 1);

  const score = reliabilityScore(health);
  assert.ok(score >= 0 && score <= 100);
}

function createTestClient(): ComposioSdkClient {
  return {
    tools: {
      async get(): Promise<unknown> {
        return [{ function: { name: 'GITHUB_ACTIONS_TRIGGER_WORKFLOW' } }];
      },
      async execute(): Promise<ComposioExecuteResponseLike> {
        return {
          successful: true,
          data: {
            id: `action-${Date.now()}`
          },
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
        return { id: connectionId, status: 'ACTIVE', toolkit: { slug: 'github' } };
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

async function testReliabilityAutomationRealExecution(): Promise<void> {
  setComposioClientForTests(createTestClient());
  const result = await runReliabilityAutomationReal({
    tenantId: 'tenant-a',
    workspaceId: 'workspace-ops',
    releaseArtifacts: [
      {
        artifactId: 'artifact-auth-1',
        serviceName: 'auth-service',
        version: '1.2.1',
        canaryPct: 10
      }
    ],
    sloTargets: [
      {
        serviceName: 'auth-service',
        availabilityTarget: 99.5,
        latencyP95TargetMs: 250
      }
    ],
    sloMetrics: [
      {
        serviceName: 'auth-service',
        availability: 99.8,
        latencyP95Ms: 190,
        errorRate: 0.01
      }
    ],
    repository: 'stuly/autonomous-api',
    workflowId: 'deploy.yml',
    deploymentId: 'dep-1',
    connectedAccountByToolkit: {
      github: 'conn-github',
      vercel: 'conn-vercel'
    }
  });

  assert.ok(result.attempted >= 2);
  assert.ok(result.realActions >= 1);
  setComposioClientForTests(undefined);
}

async function run(): Promise<void> {
  await testDeploymentResultInvariants();
  await testSloEvaluationAndScore();
  await testReliabilityAutomationRealExecution();
  console.log('devops-reliability tests passed');
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
