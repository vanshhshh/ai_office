export const routes = {
  health: '/health',
  createGoal: '/goals',
  listGoals: '/goals',
  getGoal: '/goals/:goalId',
  recordKpi: '/goals/:goalId/kpi',
  pauseGoal: '/goals/:goalId/pause'
} as const;