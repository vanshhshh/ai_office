import { evaluateBudget, type BudgetSnapshot } from './budget-view';
import { evaluatePolicyGate, type PolicyGateInput } from './policy-gates';

export interface ExecutiveDashboardSnapshot {
  portfolioScore: number;
  activeGoals: number;
  blockedAgents: number;
  budget: BudgetSnapshot;
  pendingActions: PolicyGateInput[];
}

export function defaultDashboardSnapshot(): ExecutiveDashboardSnapshot {
  return {
    portfolioScore: 82.6,
    activeGoals: 17,
    blockedAgents: 2,
    budget: {
      spent: 1_240_000,
      ceiling: 2_000_000,
      period: 'monthly'
    },
    pendingActions: [
      {
        action: 'launch_growth_campaign',
        riskLevel: 'medium',
        estimatedCost: 120_000,
        touchesSensitiveData: false
      },
      {
        action: 'customer_data_export',
        riskLevel: 'medium',
        estimatedCost: 60_000,
        touchesSensitiveData: true
      }
    ]
  };
}

export function renderExecutiveDashboard(
  snapshot: ExecutiveDashboardSnapshot = defaultDashboardSnapshot()
): string {
  const budget = evaluateBudget(snapshot.budget);
  const decisions = snapshot.pendingActions.map((action) => evaluatePolicyGate(action));
  const decisionMarkup = decisions
    .map(
      (decision) =>
        `<li><strong>${decision.action}</strong>: ${decision.gate.toUpperCase()} - ${decision.reason}</li>`
    )
    .join('');

  return `<!doctype html><html><body>
    <h1>Executive Console</h1>
    <p>Portfolio score: ${snapshot.portfolioScore}%</p>
    <p>Active goals: ${snapshot.activeGoals}</p>
    <p>Blocked agents: ${snapshot.blockedAgents}</p>
    <p>Budget utilization: ${budget.utilizationPct}% (${budget.status})</p>
    <ul>${decisionMarkup}</ul>
  </body></html>`;
}
