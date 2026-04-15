import assert from 'node:assert/strict';
import {
  checkBudget,
  commitSpend,
  configureBudget,
  forecastMonthlyBurn,
  getBudgetState,
  listSpends
} from '../src/service';

function engineId(): string {
  return `engine-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`;
}

async function testBudgetConfigurationAndChecks(): Promise<void> {
  const id = engineId();
  const state = configureBudget({
    engineId: id,
    monthlyCeiling: 100_000,
    currency: 'INR'
  });

  assert.equal(state.spent, 0);
  assert.equal(state.remaining, 100_000);

  const allowed = checkBudget(id, 25_000);
  assert.equal(allowed.allowed, true);

  const blocked = checkBudget(id, 120_000);
  assert.equal(blocked.allowed, false);
  assert.match(blocked.reason, /Budget ceiling exceeded/);
}

async function testCommitSpendAndForecast(): Promise<void> {
  const id = engineId();
  configureBudget({
    engineId: id,
    monthlyCeiling: 80_000,
    currency: 'INR'
  });

  commitSpend({
    engineId: id,
    amount: 20_000,
    note: 'Campaign spend'
  });
  commitSpend({
    engineId: id,
    amount: 10_000,
    note: 'Tooling spend'
  });

  const state = getBudgetState(id);
  assert.equal(state?.spent, 30_000);
  assert.equal(state?.remaining, 50_000);

  const forecast = forecastMonthlyBurn(id);
  assert.ok((forecast ?? 0) > 0);
}

async function testTenantIsolationInBudgets(): Promise<void> {
  const engine = engineId();
  configureBudget({
    engineId: engine,
    tenantId: 'tenant-a',
    workspaceId: 'workspace-1',
    monthlyCeiling: 50_000,
    currency: 'INR'
  });
  configureBudget({
    engineId: engine,
    tenantId: 'tenant-b',
    workspaceId: 'workspace-1',
    monthlyCeiling: 30_000,
    currency: 'INR'
  });

  commitSpend({
    engineId: engine,
    tenantId: 'tenant-a',
    workspaceId: 'workspace-1',
    amount: 10_000
  });

  const tenantAState = getBudgetState(engine, {
    tenantId: 'tenant-a',
    workspaceId: 'workspace-1'
  });
  const tenantBState = getBudgetState(engine, {
    tenantId: 'tenant-b',
    workspaceId: 'workspace-1'
  });

  assert.equal(tenantAState?.spent, 10_000);
  assert.equal(tenantBState?.spent, 0);

  const tenantBCheck = checkBudget(
    engine,
    31_000,
    {
      tenantId: 'tenant-b',
      workspaceId: 'workspace-1'
    }
  );
  assert.equal(tenantBCheck.allowed, false);

  const tenantASpends = listSpends(engine, {
    tenantId: 'tenant-a',
    workspaceId: 'workspace-1'
  });
  const tenantBSpends = listSpends(engine, {
    tenantId: 'tenant-b',
    workspaceId: 'workspace-1'
  });

  assert.equal(tenantASpends.length, 1);
  assert.equal(tenantBSpends.length, 0);
}

async function run(): Promise<void> {
  await testBudgetConfigurationAndChecks();
  await testCommitSpendAndForecast();
  await testTenantIsolationInBudgets();
  console.log('budget-governor tests passed');
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
