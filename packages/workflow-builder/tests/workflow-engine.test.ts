import assert from 'node:assert/strict';
import { WorkflowEngine, type WorkflowDefinition, type WorkflowEvent } from '../src';

interface TestState {
  count: number;
  rolledBack: boolean;
}

async function testRetriesAndCompletion(): Promise<void> {
  let unstableAttempts = 0;
  const events: WorkflowEvent[] = [];

  const definition: WorkflowDefinition<TestState> = {
    id: 'wf-retry-success',
    initialState: {
      count: 0,
      rolledBack: false
    },
    steps: [
      {
        id: 'seed',
        run: () => ({
          patch: {
            count: 1
          },
          note: 'seed complete'
        })
      },
      {
        id: 'unstable',
        retryPolicy: {
          maxAttempts: 2,
          backoffMs: 1,
          strategy: 'fixed'
        },
        run: ({ state }) => {
          unstableAttempts += 1;
          if (unstableAttempts === 1) {
            throw new Error('transient failure');
          }

          return {
            patch: {
              count: state.count + 1
            }
          };
        }
      }
    ]
  };

  const engine = new WorkflowEngine(definition);
  const result = await engine.run(undefined, {
    onEvent: (event) => {
      events.push(event);
    }
  });

  assert.equal(result.status, 'completed');
  assert.equal(result.state.count, 2);
  assert.equal(result.steps.length, 2);
  assert.equal(result.steps[1].attempts, 2);
  assert.ok(events.some((event) => event.type === 'step_retry' && event.stepId === 'unstable'));
}

async function testRollbackOnFailure(): Promise<void> {
  let rollbackCalled = false;

  const definition: WorkflowDefinition<TestState> = {
    id: 'wf-rollback',
    initialState: {
      count: 0,
      rolledBack: false
    },
    steps: [
      {
        id: 'write',
        run: () => ({
          patch: {
            count: 1
          }
        }),
        rollback: ({ state }) => {
          rollbackCalled = true;
          state.rolledBack = true;
        }
      },
      {
        id: 'fail',
        retryPolicy: {
          maxAttempts: 1,
          backoffMs: 1
        },
        run: () => {
          throw new Error('hard failure');
        }
      }
    ]
  };

  const engine = new WorkflowEngine(definition);
  const result = await engine.run();

  assert.equal(result.status, 'failed');
  assert.equal(result.steps[1].status, 'failed');
  assert.equal(rollbackCalled, true);
}

async function run(): Promise<void> {
  await testRetriesAndCompletion();
  await testRollbackOnFailure();
  console.log('workflow-builder tests passed');
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
