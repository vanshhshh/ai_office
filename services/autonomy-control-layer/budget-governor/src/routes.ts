export const routes = {
  health: '/health',
  configurePolicy: '/budgets',
  getBudget: '/budgets/:engineId',
  checkBudget: '/budgets/:engineId/check',
  commitSpend: '/budgets/:engineId/spend',
  listSpends: '/budgets/:engineId/spends'
} as const;