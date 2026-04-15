import {
  buildPromptVariants,
  recommendPromptUpgrades,
  runPromptABTest,
  runWeeklyPromptAutoUpgrade,
  runPromptOptimizationCycle,
  scorePromptQuality
} from './service';

export const promptIntelligenceController = {
  buildPromptVariants,
  scorePromptQuality,
  runPromptABTest,
  recommendPromptUpgrades,
  runPromptOptimizationCycle,
  runWeeklyPromptAutoUpgrade
};
