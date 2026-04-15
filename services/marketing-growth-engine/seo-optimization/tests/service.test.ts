import assert from 'node:assert/strict';
import {
  buildKeywordPlan,
  createLandingPageRecommendations,
  estimateOrganicLeads
} from '../src/service';

async function testKeywordPlanning(): Promise<void> {
  const plan = buildKeywordPlan({
    topic: 'b2b growth automation',
    market: 'india',
    monthlyContentPieces: 10
  });

  assert.equal(plan.topic, 'b2b growth automation');
  assert.equal(plan.market, 'india');
  assert.equal(plan.clusters.length, 3);
  assert.equal(plan.monthlyContentPieces, 10);
}

async function testForecastAndRecommendations(): Promise<void> {
  const plan = buildKeywordPlan({
    topic: 'pipeline optimization',
    market: 'global',
    monthlyContentPieces: 12
  });

  const forecast = estimateOrganicLeads(plan, {
    domainAuthority: 52,
    conversionRate: 0.03
  });

  assert.ok(forecast.projectedSessions > 0);
  assert.ok(forecast.projectedLeads >= 0);
  assert.ok(forecast.conversionRate >= 0.005 && forecast.conversionRate <= 0.2);

  const recommendations = createLandingPageRecommendations(plan);
  assert.ok(recommendations.length >= 4);
}

async function run(): Promise<void> {
  await testKeywordPlanning();
  await testForecastAndRecommendations();
  console.log('seo-optimization tests passed');
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
