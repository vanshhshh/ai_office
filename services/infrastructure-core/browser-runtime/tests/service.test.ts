import assert from 'node:assert/strict';
import { normalizeActionPlan, type BrowserRuntimeJobPayload } from '../src/service';

function samplePayload(overrides?: Partial<BrowserRuntimeJobPayload>): BrowserRuntimeJobPayload {
  return {
    tenantId: 'tenant-a',
    workspaceId: 'workspace-1',
    objectiveId: 'objective-1',
    startUrl: 'https://example.com',
    maxBudget: 100,
    actions: [
      {
        type: 'goto',
        url: 'https://example.com',
        cost: 3
      },
      {
        type: 'wait_for',
        selector: 'body',
        cost: 2
      }
    ],
    ...overrides
  };
}

async function testNormalizeActionPlanReturnsActions(): Promise<void> {
  const normalized = normalizeActionPlan(samplePayload());
  assert.equal(normalized.length, 2);
}

async function testNormalizeActionPlanEnforcesHardLimit(): Promise<void> {
  const actions = Array.from({ length: 40 }).map(() => ({
    type: 'wait_for' as const,
    selector: 'body',
    cost: 1
  }));

  assert.throws(() => normalizeActionPlan(samplePayload({ actions })), /max step limit/i);
}

async function run(): Promise<void> {
  await testNormalizeActionPlanReturnsActions();
  await testNormalizeActionPlanEnforcesHardLimit();
  console.log('browser-runtime tests passed');
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
