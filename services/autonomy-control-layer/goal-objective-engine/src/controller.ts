import { createGoal, evaluateGoal, getGoal, listGoals, pauseGoal, recordGoalKpi } from './service';

export const goalController = {
  createGoal,
  getGoal,
  listGoals,
  pauseGoal,
  recordGoalKpi,
  evaluateGoal
};