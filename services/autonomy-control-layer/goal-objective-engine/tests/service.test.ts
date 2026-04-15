import assert from 'node:assert/strict';
import {
  createGoal,
  listGoals,
  pauseGoal,
  recordGoalKpi
} from '../src/service';

function uniqueOwner(): string {
  return `engine-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`;
}

async function testGoalLifecycleProgression(): Promise<void> {
  const goal = createGoal({
    title: 'Reach 100 qualified leads',
    ownerEngineId: uniqueOwner(),
    comparator: 'gte',
    targetValue: 100,
    budgetCeiling: 200_000,
    escalationThresholdPct: 0.6
  });

  const atRisk = recordGoalKpi(goal.id, 40);
  assert.equal(atRisk?.status, 'at_risk');

  const active = recordGoalKpi(goal.id, 70);
  assert.equal(active?.status, 'active');

  const completed = recordGoalKpi(goal.id, 100);
  assert.equal(completed?.status, 'completed');
}

async function testPausedGoalDoesNotAutoTransition(): Promise<void> {
  const goal = createGoal({
    title: 'Keep churn under 5%',
    ownerEngineId: uniqueOwner(),
    comparator: 'lte',
    targetValue: 5,
    budgetCeiling: 120_000
  });

  const paused = pauseGoal(goal.id);
  assert.equal(paused?.status, 'paused');

  const afterUpdate = recordGoalKpi(goal.id, 3);
  assert.equal(afterUpdate?.status, 'paused');
}

async function testTenantScopedListing(): Promise<void> {
  createGoal({
    title: 'Tenant A lead target',
    ownerEngineId: uniqueOwner(),
    tenantId: 'tenant-a',
    workspaceId: 'workspace-1',
    comparator: 'gte',
    targetValue: 50,
    budgetCeiling: 90_000
  });

  createGoal({
    title: 'Tenant B lead target',
    ownerEngineId: uniqueOwner(),
    tenantId: 'tenant-b',
    workspaceId: 'workspace-1',
    comparator: 'gte',
    targetValue: 60,
    budgetCeiling: 95_000
  });

  const tenantAGoals = listGoals({ tenantId: 'tenant-a', workspaceId: 'workspace-1' });
  const tenantBGoals = listGoals({ tenantId: 'tenant-b', workspaceId: 'workspace-1' });

  assert.ok(tenantAGoals.length >= 1);
  assert.ok(tenantBGoals.length >= 1);
  assert.ok(tenantAGoals.every((goal) => goal.tenantId === 'tenant-a'));
  assert.ok(tenantBGoals.every((goal) => goal.tenantId === 'tenant-b'));
}

async function run(): Promise<void> {
  await testGoalLifecycleProgression();
  await testPausedGoalDoesNotAutoTransition();
  await testTenantScopedListing();
  console.log('goal-objective-engine tests passed');
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
