import {
  buildUniversalPlan,
  classifyIntent,
  runUniversalIntelligence,
  scoreResponseQuality
} from './service';

export const universalIntelligenceController = {
  classifyIntent,
  buildUniversalPlan,
  scoreResponseQuality,
  runUniversalIntelligence
};