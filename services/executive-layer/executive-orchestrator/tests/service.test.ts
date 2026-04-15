import assert from 'node:assert/strict';
import {
  setComposioClientForTests,
  type ComposioSdkClient
} from '../../../../packages/composio-integration/src';
import {
  recordActionExecution,
  resetObservabilityForTests
} from '../../../../packages/observability-plane/src';
import {
  runEnterpriseAutonomyCycle,
  runExecutiveCycle
} from '../src/service';
import { getBudgetState } from '../../../autonomy-control-layer/budget-governor/src/service';

function candidate(input: {
  id: string;
  capability: string;
  estimatedCost: number;
}) {
  return {
    id: input.id,
    capabilities: [input.capability],
    autonomyLevel: 3 as const,
    confidence: 0.82,
    currentLoad: 0.25,
    estimatedCost: input.estimatedCost,
    enabled: true
  };
}

function uniqueId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`;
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
            id: 'ext-1'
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
          items: [
            { id: 'conn-hubspot', status: 'ACTIVE', toolkit: { slug: 'hubspot' } },
            { id: 'conn-salesforce', status: 'ACTIVE', toolkit: { slug: 'salesforce' } },
            { id: 'conn-apollo', status: 'ACTIVE', toolkit: { slug: 'apollo' } },
            { id: 'conn-gmail', status: 'ACTIVE', toolkit: { slug: 'gmail' } },
            { id: 'conn-linkedin', status: 'ACTIVE', toolkit: { slug: 'linkedin' } },
            { id: 'conn-googleads', status: 'ACTIVE', toolkit: { slug: 'googleads' } },
            { id: 'conn-meta', status: 'ACTIVE', toolkit: { slug: 'meta_ads' } },
            { id: 'conn-instagram', status: 'ACTIVE', toolkit: { slug: 'instagram' } },
            { id: 'conn-x', status: 'ACTIVE', toolkit: { slug: 'x' } },
            { id: 'conn-stripe', status: 'ACTIVE', toolkit: { slug: 'stripe' } },
            { id: 'conn-notion', status: 'ACTIVE', toolkit: { slug: 'notion' } },
            { id: 'conn-linear', status: 'ACTIVE', toolkit: { slug: 'linear' } },
            { id: 'conn-gcalendar', status: 'ACTIVE', toolkit: { slug: 'google_calendar' } },
            { id: 'conn-asana', status: 'ACTIVE', toolkit: { slug: 'asana' } },
            { id: 'conn-gsheets', status: 'ACTIVE', toolkit: { slug: 'google_sheets' } }
          ]
        };
      },
      async get() {
        return { id: 'conn-1', status: 'ACTIVE' };
      },
      async delete() {
        return {};
      },
      async link() {
        return { id: 'conn-1', status: 'INITIATED' };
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

async function testCycleCompletesWithinGuardrails(): Promise<void> {
  const ownerEngineId = uniqueId('paid-ads');
  const result = runExecutiveCycle({
    title: 'Launch qualified lead campaign',
    requiredCapability: 'campaign_launch',
    ownerEngineId,
    targetValue: 50,
    comparator: 'gte',
    budgetCeiling: 20_000,
    candidateAgents: [candidate({ id: 'paid-ads', capability: 'campaign_launch', estimatedCost: 9_000 })],
    riskLevel: 'low',
    expectedKpiDelta: 9
  });

  assert.equal(result.status, 'completed');
  assert.equal(result.selectedAgentId, 'paid-ads');
  assert.equal(result.spendCommitted, 9_000);
  assert.equal(result.resultingKpiValue, 9);

  const budget = getBudgetState(ownerEngineId);
  assert.ok(budget);
  assert.equal(budget?.spent, 9_000);
  assert.equal(budget?.remaining, 11_000);
}

async function testCycleBlocksWhenBudgetExceededFromPriorSpend(): Promise<void> {
  const ownerEngineId = uniqueId('growth-loop');

  const firstRun = runExecutiveCycle({
    title: 'Initial spend allocation',
    requiredCapability: 'campaign_launch',
    ownerEngineId,
    targetValue: 100,
    comparator: 'gte',
    budgetCeiling: 10_000,
    candidateAgents: [candidate({ id: 'paid-ads', capability: 'campaign_launch', estimatedCost: 8_000 })],
    riskLevel: 'low',
    expectedKpiDelta: 5
  });

  assert.equal(firstRun.status, 'completed');

  const secondRun = runExecutiveCycle({
    title: 'Follow-up spend beyond remaining budget',
    requiredCapability: 'campaign_launch',
    ownerEngineId,
    targetValue: 100,
    comparator: 'gte',
    budgetCeiling: 10_000,
    candidateAgents: [candidate({ id: 'paid-ads', capability: 'campaign_launch', estimatedCost: 3_000 })],
    riskLevel: 'low',
    expectedKpiDelta: 4
  });

  assert.equal(secondRun.status, 'blocked');
  assert.match(secondRun.reason, /Budget ceiling exceeded/);
  assert.equal(secondRun.spendCommitted, 0);
}

async function testCycleBlocksOnHighRiskAction(): Promise<void> {
  const ownerEngineId = uniqueId('oversight-block');
  const result = runExecutiveCycle({
    title: 'Run high-risk migration without manual review',
    requiredCapability: 'campaign_launch',
    ownerEngineId,
    targetValue: 30,
    comparator: 'gte',
    budgetCeiling: 15_000,
    candidateAgents: [candidate({ id: 'paid-ads', capability: 'campaign_launch', estimatedCost: 5_000 })],
    riskLevel: 'high',
    expectedKpiDelta: 3
  });

  assert.equal(result.status, 'blocked');
  assert.match(result.reason, /High-risk actions require manual approval/);
}

async function testEnterpriseCycleCoversAllAgents(): Promise<void> {
  const cycle = await runEnterpriseAutonomyCycle({
    tenantId: uniqueId('tenant-enterprise'),
    workspaceId: uniqueId('workspace-enterprise'),
    disableExternalActions: true
  });

  assert.equal(cycle.totals.totalAgents, 38);
  assert.equal(cycle.totals.advisory, 2);
  assert.equal(cycle.totals.blocked, 0);
  assert.equal(cycle.evaluations.length, 38);
  assert.ok(cycle.portfolioScore > 0);
}

async function testEnterpriseCycleExecutesExternalActions(): Promise<void> {
  setComposioClientForTests(testComposioClient());
  const cycle = await runEnterpriseAutonomyCycle({
    tenantId: uniqueId('tenant-tools'),
    workspaceId: uniqueId('workspace-tools'),
    connectedToolkits: [
      'hubspot',
      'salesforce',
      'apollo',
      'gmail',
      'linkedin',
      'whatsapp_business',
      'slack',
      'googleads',
      'meta_ads',
      'instagram',
      'x',
      'stripe',
      'notion',
      'linear',
      'google_calendar',
      'asana',
      'google_sheets'
    ],
    disableExternalActions: false
  });

  const externalUsed = cycle.results.filter((result) => result.usedExternalAction).length;
  assert.ok(externalUsed >= 6);
  assert.ok(cycle.totals.executed >= 34);
  setComposioClientForTests(undefined);
}

async function testEnterpriseCycleAutoThrottlePausesNonCriticalAgents(): Promise<void> {
  resetObservabilityForTests();
  const tenantId = uniqueId('tenant-throttle');
  const workspaceId = uniqueId('workspace-throttle');

  for (let index = 0; index < 5; index += 1) {
    recordActionExecution({
      tenantId,
      workspaceId,
      agentId: 'design-ux',
      objectiveId: `objective-throttle-${index}`,
      actionType: 'test_fallback',
      toolkitSlug: 'notion',
      executionMode: 'real',
      success: false,
      error: 'forced fallback failure'
    });
  }

  const cycle = await runEnterpriseAutonomyCycle({
    tenantId,
    workspaceId,
    disableExternalActions: true
  });

  const pausedAgents = cycle.results.filter((result) =>
    result.reason.includes('Non-critical agent paused by observability guard')
  );
  assert.ok(pausedAgents.length > 0);

  const criticalAgent = cycle.results.find((result) => result.agentId === 'fullstack-dev');
  assert.ok(criticalAgent);
  assert.notEqual(criticalAgent?.reason.includes('Non-critical agent paused by observability guard'), true);
}

async function run(): Promise<void> {
  await testCycleCompletesWithinGuardrails();
  await testCycleBlocksWhenBudgetExceededFromPriorSpend();
  await testCycleBlocksOnHighRiskAction();
  await testEnterpriseCycleCoversAllAgents();
  await testEnterpriseCycleExecutesExternalActions();
  await testEnterpriseCycleAutoThrottlePausesNonCriticalAgents();
  console.log('executive-orchestrator tests passed');
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
