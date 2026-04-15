import assert from 'node:assert/strict';
import {
  setComposioClientForTests,
  type ComposioSdkClient
} from '../../../../packages/composio-integration/src';
import {
  buildOutreachSequence,
  dispatchOutreachSequenceReal,
  estimateOutreachCost,
  executeOutreachSequence
} from '../src/service';

const leads = [
  {
    leadId: 'lead-1',
    email: 'a@company.com',
    score: 88,
    company: 'company-a',
    role: 'Founder'
  },
  {
    leadId: 'lead-2',
    email: 'b@company.com',
    score: 76,
    company: 'company-b',
    role: 'CEO'
  },
  {
    leadId: 'lead-3',
    email: 'c@company.com',
    score: 63,
    company: 'company-c',
    role: 'VP Growth'
  }
];

function testComposioClient(): ComposioSdkClient {
  return {
    tools: {
      async get(): Promise<unknown> {
        return [{ function: { name: 'GMAIL_SEND_EMAIL' } }];
      },
      async execute(): Promise<{
        successful: boolean;
        data: Record<string, unknown>;
        error: string | null;
      }> {
        return {
          successful: true,
          data: {
            dispatched: true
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
        return { items: [] };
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

async function testSequencePlanningAndCost(): Promise<void> {
  const plan = buildOutreachSequence({
    leads,
    channels: ['email', 'linkedin', 'whatsapp'],
    maxTouches: 3
  });

  assert.equal(plan.sequences.length, leads.length);
  assert.equal(plan.totalSteps, leads.length * 3);
  assert.equal(estimateOutreachCost(plan), plan.totalSteps * 12);
}

async function testExecutionTotalsStayConsistent(): Promise<void> {
  const plan = buildOutreachSequence({
    leads,
    channels: ['email', 'linkedin'],
    maxTouches: 2
  });

  const execution = executeOutreachSequence(leads, plan);

  assert.equal(execution.totals.contacted, leads.length);
  assert.equal(execution.responses.length, leads.length);
  assert.ok(execution.totals.opened >= execution.totals.replied);
  assert.ok(execution.totals.replied >= execution.totals.meetingsBooked);
}

async function testRealDispatchPath(): Promise<void> {
  setComposioClientForTests(testComposioClient());
  const plan = buildOutreachSequence({
    leads,
    channels: ['email'],
    maxTouches: 1
  });

  const result = await dispatchOutreachSequenceReal({
    tenantId: 'tenant-a',
    workspaceId: 'workspace-1',
    leads,
    plan,
    maxActionsPerRun: 3
  });

  assert.equal(result.attempted, 3);
  assert.equal(result.successful, 3);
  assert.ok(result.totalSpend > 0);
  setComposioClientForTests(undefined);
}

async function run(): Promise<void> {
  await testSequencePlanningAndCost();
  await testExecutionTotalsStayConsistent();
  await testRealDispatchPath();
  console.log('outreach-communication tests passed');
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
