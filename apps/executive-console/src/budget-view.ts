export interface BudgetSnapshot {
  spent: number;
  ceiling: number;
  period: 'daily' | 'weekly' | 'monthly';
}

export interface BudgetEvaluation {
  utilizationRatio: number;
  utilizationPct: number;
  remaining: number;
  status: 'healthy' | 'watch' | 'critical';
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function budgetUtilization(spent: number, ceiling: number): number {
  if (ceiling <= 0) {
    return 0;
  }

  return clamp(spent / ceiling, 0, 1);
}

export function evaluateBudget(snapshot: BudgetSnapshot): BudgetEvaluation {
  const utilizationRatio = budgetUtilization(snapshot.spent, snapshot.ceiling);
  const utilizationPct = Number((utilizationRatio * 100).toFixed(2));
  const remaining = Math.max(0, snapshot.ceiling - snapshot.spent);
  const status = utilizationPct >= 90 ? 'critical' : utilizationPct >= 75 ? 'watch' : 'healthy';

  return {
    utilizationRatio,
    utilizationPct,
    remaining,
    status
  };
}
