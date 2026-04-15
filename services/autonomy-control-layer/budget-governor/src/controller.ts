import {
  checkBudget,
  commitSpend,
  configureBudget,
  forecastMonthlyBurn,
  getBudgetState,
  listBudgetStates,
  listSpends
} from './service';

export const budgetController = {
  configureBudget,
  getBudgetState,
  checkBudget,
  commitSpend,
  listBudgetStates,
  listSpends,
  forecastMonthlyBurn
};