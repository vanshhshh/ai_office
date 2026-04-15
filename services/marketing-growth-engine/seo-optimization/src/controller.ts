import {
  buildKeywordPlan,
  createLandingPageRecommendations,
  estimateOrganicLeads,
  runSeoOptimizationReal
} from './service';

export const seoController = {
  buildKeywordPlan,
  estimateOrganicLeads,
  createLandingPageRecommendations,
  runSeoOptimizationReal
};

export function runSeoPipeline(input: {
  topic: string;
  market: string;
  monthlyContentPieces: number;
  domainAuthority: number;
  conversionRate: number;
}) {
  const plan = buildKeywordPlan({
    topic: input.topic,
    market: input.market,
    monthlyContentPieces: input.monthlyContentPieces
  });

  const forecast = estimateOrganicLeads(plan, {
    domainAuthority: input.domainAuthority,
    conversionRate: input.conversionRate
  });

  const recommendations = createLandingPageRecommendations(plan);

  return {
    plan,
    forecast,
    recommendations
  };
}
