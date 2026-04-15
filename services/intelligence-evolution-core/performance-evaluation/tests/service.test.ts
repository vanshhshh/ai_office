import assert from 'node:assert/strict';
import {
  detectRegressions,
  evaluateEngines,
  generateOptimizationRecommendations,
  portfolioScore
} from '../src/service';

const metrics = [
  {
    engineId: 'paid-ads',
    kpiScore: 82,
    reliabilityScore: 79,
    costEfficiencyScore: 68,
    failureRatePct: 3.2
  },
  {
    engineId: 'sales-execution',
    kpiScore: 58,
    reliabilityScore: 60,
    costEfficiencyScore: 55,
    failureRatePct: 7.4
  }
];

async function testEngineEvaluationAndPortfolioScore(): Promise<void> {
  const evaluations = evaluateEngines(metrics);
  assert.equal(evaluations.length, 2);
  assert.ok(evaluations.every((item) => item.compositeScore >= 0 && item.compositeScore <= 100));

  const score = portfolioScore(evaluations);
  assert.ok(score >= 0 && score <= 100);
}

async function testRegressionAndRecommendations(): Promise<void> {
  const evaluations = evaluateEngines(metrics);
  const regressions = detectRegressions(
    evaluations,
    {
      'paid-ads': 85,
      'sales-execution': 75
    },
    5
  );
  assert.equal(regressions.length >= 1, true);

  const recommendations = generateOptimizationRecommendations(evaluations, regressions);
  assert.equal(recommendations.length >= 1, true);
}

async function run(): Promise<void> {
  await testEngineEvaluationAndPortfolioScore();
  await testRegressionAndRecommendations();
  console.log('performance-evaluation tests passed');
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
