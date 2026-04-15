import assert from 'node:assert/strict';
import { budgetUtilization, evaluateBudget } from '../src/budget-view';
import { renderExecutiveDashboard } from '../src/dashboard';
import { bootstrapApp } from '../src/main';
import { checkPolicyGate, evaluatePolicyGate } from '../src/policy-gates';
import { renderRoute, routes } from '../src/routes';

async function testBudgetEvaluation(): Promise<void> {
  assert.equal(budgetUtilization(30, 100), 0.3);
  assert.equal(budgetUtilization(150, 100), 1);
  assert.equal(budgetUtilization(10, 0), 0);

  const budget = evaluateBudget({
    spent: 76_000,
    ceiling: 100_000,
    period: 'monthly'
  });

  assert.equal(budget.utilizationPct, 76);
  assert.equal(budget.status, 'watch');
  assert.equal(budget.remaining, 24_000);
}

async function testPolicyGateDecisions(): Promise<void> {
  const blocked = evaluatePolicyGate({
    action: 'delete_customer_records',
    riskLevel: 'low',
    estimatedCost: 1_000,
    touchesSensitiveData: false
  });
  assert.equal(blocked.gate, 'deny');

  const review = evaluatePolicyGate({
    action: 'customer_data_export',
    riskLevel: 'medium',
    estimatedCost: 90_000,
    touchesSensitiveData: true
  });
  assert.equal(review.gate, 'review');

  const allowed = evaluatePolicyGate({
    action: 'launch_growth_campaign',
    riskLevel: 'low',
    estimatedCost: 10_000,
    touchesSensitiveData: false
  });
  assert.equal(allowed.gate, 'allow');
  assert.equal(checkPolicyGate('launch_growth_campaign'), true);
}

async function testRenderersAndRoutes(): Promise<void> {
  const dashboard = renderExecutiveDashboard();
  assert.match(dashboard, /Executive Console/);
  assert.match(dashboard, /Budget utilization/);

  for (const route of routes) {
    const rendered = renderRoute(route);
    assert.match(rendered, /<!doctype html>/i);
    assert.ok(!rendered.includes('Route Not Found'));
  }

  const unknown = renderRoute('/unknown');
  assert.ok(unknown.includes('Route Not Found'));

  const boot = bootstrapApp('/budget');
  assert.match(boot, /Budget View/);
}

async function run(): Promise<void> {
  await testBudgetEvaluation();
  await testPolicyGateDecisions();
  await testRenderersAndRoutes();
  console.log('executive-console tests passed');
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
