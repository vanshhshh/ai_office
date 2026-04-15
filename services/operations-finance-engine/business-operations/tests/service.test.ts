import assert from 'node:assert/strict';
import {
  executeSopWorkflowReal,
  registerSopTemplate,
  runSopWorkflow,
  workflowHealth
} from '../src/service';
import { setComposioClientForTests } from '../../../../packages/composio-integration/src';
import type {
  ComposioConnectionRequestLike,
  ComposioConnectedAccountLike,
  ComposioExecuteResponseLike,
  ComposioSdkClient,
  ComposioToolkitsListLike
} from '../../../../packages/composio-integration/src';

async function testWorkflowBlocksWithoutRequiredApprovals(): Promise<void> {
  const template = registerSopTemplate({
    name: 'Ops Delivery Cycle',
    steps: [
      {
        id: 'step-1',
        name: 'Procurement check',
        owner: 'supply-chain',
        requiresApproval: false,
        status: 'pending'
      },
      {
        id: 'step-2',
        name: 'Compliance signoff',
        owner: 'compliance-legal',
        requiresApproval: true,
        status: 'pending'
      }
    ]
  });

  const run = runSopWorkflow({
    templateId: template.id,
    objective: 'Fulfill enterprise deployment',
    approvals: {}
  });

  assert.ok(run);
  assert.equal(run?.steps.filter((step) => step.status === 'blocked').length, 1);
  const health = workflowHealth(run!);
  assert.equal(health.status, 'at_risk');
}

async function testWorkflowCompletesWithApprovals(): Promise<void> {
  const template = registerSopTemplate({
    name: 'Secure Delivery Workflow',
    steps: [
      {
        id: 'step-a',
        name: 'Security approval',
        owner: 'security-zero-trust',
        requiresApproval: true,
        status: 'pending'
      },
      {
        id: 'step-b',
        name: 'Finance closeout',
        owner: 'finance-billing',
        requiresApproval: false,
        status: 'pending'
      }
    ]
  });

  const run = runSopWorkflow({
    templateId: template.id,
    objective: 'Close month-end operations',
    approvals: {
      'step-a': true
    }
  });

  assert.ok(run);
  assert.equal(run?.completionRate, 100);
  const health = workflowHealth(run!);
  assert.equal(health.status, 'healthy');
  assert.equal(health.blockedSteps, 0);
}

function createTestClient(): ComposioSdkClient {
  return {
    tools: {
      async get(): Promise<unknown> {
        return [{ function: { name: 'ASANA_CREATE_TASK' } }];
      },
      async execute(): Promise<ComposioExecuteResponseLike> {
        return {
          successful: true,
          data: { id: `task-${Date.now()}` },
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
        return { id: connectionId, status: 'ACTIVE', toolkit: { slug: 'asana' } };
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

async function testBusinessOpsRealExecution(): Promise<void> {
  setComposioClientForTests(createTestClient());
  const template = registerSopTemplate({
    name: 'Autonomous Ops Workflow',
    steps: [
      {
        id: 'step-1',
        name: 'Create rollout task',
        owner: 'ops',
        requiresApproval: false,
        status: 'pending'
      }
    ]
  });

  const result = await executeSopWorkflowReal({
    tenantId: 'tenant-a',
    workspaceId: 'workspace-ops',
    templateId: template.id,
    objective: 'Run autonomous SOP',
    approvals: {},
    connectedAccountByToolkit: {
      asana: 'conn-asana',
      slack: 'conn-slack'
    }
  });

  assert.ok(result.attempted >= 1);
  assert.ok(result.realActions >= 1);
  setComposioClientForTests(undefined);
}

async function run(): Promise<void> {
  await testWorkflowBlocksWithoutRequiredApprovals();
  await testWorkflowCompletesWithApprovals();
  await testBusinessOpsRealExecution();
  console.log('business-operations tests passed');
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
