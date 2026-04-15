import { defaultDashboardSnapshot, renderExecutiveDashboard } from './dashboard';
import { evaluateBudget } from './budget-view';
import { evaluatePolicyGate } from './policy-gates';

export type ExecutiveRoute =
  | '/'
  | '/dashboard'
  | '/budget'
  | '/policy'
  | '/settings';

type RouteRenderer = () => string;

function renderBudgetPage(): string {
  const evaluation = evaluateBudget({
    spent: 1_240_000,
    ceiling: 2_000_000,
    period: 'monthly'
  });

  return `<!doctype html><html><body><h1>Budget View</h1><p>Utilization ${evaluation.utilizationPct}%</p><p>Status ${evaluation.status}</p><p>Remaining ${evaluation.remaining}</p></body></html>`;
}

function renderPolicyPage(): string {
  const decision = evaluatePolicyGate({
    action: 'customer_data_export',
    riskLevel: 'medium',
    estimatedCost: 60_000,
    touchesSensitiveData: true
  });

  return `<!doctype html><html><body><h1>Policy Gates</h1><p>${decision.action}: ${decision.gate}</p><p>${decision.reason}</p></body></html>`;
}

function renderSettingsPage(): string {
  const mode = process.env.EXEC_CONSOLE_MODE ?? 'live';
  return `<!doctype html><html><body><h1>Settings</h1><p>Mode: ${mode}</p></body></html>`;
}

const routeTable: Record<ExecutiveRoute, RouteRenderer> = {
  '/': () => renderExecutiveDashboard(defaultDashboardSnapshot()),
  '/dashboard': () => renderExecutiveDashboard(defaultDashboardSnapshot()),
  '/budget': renderBudgetPage,
  '/policy': renderPolicyPage,
  '/settings': renderSettingsPage
};

export const routes = Object.keys(routeTable) as ExecutiveRoute[];

export function renderRoute(path: string): string {
  const renderer = routeTable[path as ExecutiveRoute];
  if (renderer) {
    return renderer();
  }

  return `<!doctype html><html><body><h1>Route Not Found</h1><p>${path}</p></body></html>`;
}
