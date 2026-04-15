import assert from 'node:assert/strict';
import {
  estimateAiCost,
  planAiEngineeringProject,
  planAiEngineeringProjectReal
} from '../src/service';
import { setComposioClientForTests } from '../../../../packages/composio-integration/src';
import type {
  ComposioConnectionRequestLike,
  ComposioConnectedAccountLike,
  ComposioExecuteResponseLike,
  ComposioSdkClient,
  ComposioToolkitsListLike
} from '../../../../packages/composio-integration/src';

async function testCostEstimationRespectsBudgetFlag(): Promise<void> {
  const profile = estimateAiCost({
    name: 'RAG Copilot',
    projectType: 'rag',
    monthlyUsers: 8_000,
    dataVolumeGb: 350,
    latencyTargetMs: 260,
    complianceLevel: 'medium',
    budgetPerMonth: 15_000
  });

  assert.equal(profile.withinBudget, false);
  assert.ok(profile.totalEstimatedMonthly > 15_000);
}

async function testProjectPlanContainsArchitectureAndMilestones(): Promise<void> {
  const plan = planAiEngineeringProject({
    name: 'Multimodal Claims Assistant',
    projectType: 'multimodal',
    monthlyUsers: 2_400,
    dataVolumeGb: 180,
    latencyTargetMs: 320,
    complianceLevel: 'high',
    budgetPerMonth: 220_000
  });

  assert.equal(plan.projectType, 'multimodal');
  assert.ok(plan.architecture.length >= 3);
  assert.equal(plan.milestones.length, 4);
  assert.ok(['low', 'medium', 'high'].includes(plan.deliveryRisk.status));
}

function createTestClient(): ComposioSdkClient {
  return {
    tools: {
      async get(): Promise<unknown> {
        return [{ function: { name: 'GITHUB_CREATE_REPOSITORY' } }];
      },
      async execute(): Promise<ComposioExecuteResponseLike> {
        return {
          successful: true,
          data: { id: 'repo-1' },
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

async function testAiEngineeringRealPlanExecution(): Promise<void> {
  setComposioClientForTests(createTestClient());
  const result = await planAiEngineeringProjectReal({
    tenantId: 'tenant-a',
    workspaceId: 'workspace-ai',
    request: {
      name: 'Autonomous AI Repo',
      projectType: 'rag',
      monthlyUsers: 1200,
      dataVolumeGb: 90,
      latencyTargetMs: 260,
      complianceLevel: 'medium',
      budgetPerMonth: 180000
    },
    connectedAccountByToolkit: {
      github: 'conn-github'
    }
  });
  assert.equal(result.attempted, 1);
  assert.equal(result.actions.length, 1);
  assert.ok(result.failedActions <= result.attempted);
  setComposioClientForTests(undefined);
}

async function run(): Promise<void> {
  await testCostEstimationRespectsBudgetFlag();
  await testProjectPlanContainsArchitectureAndMilestones();
  await testAiEngineeringRealPlanExecution();
  console.log('ai-engineering tests passed');
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
