import assert from 'node:assert/strict';
import {
  pickBestStrategy,
  runScenario,
  scenarioVolatility
} from '../src/service';

const strategies = [
  {
    id: 's1',
    name: 'Balanced Growth',
    aggressiveness: 55,
    innovationBias: 68,
    costIntensity: 45
  },
  {
    id: 's2',
    name: 'Aggressive Expansion',
    aggressiveness: 82,
    innovationBias: 76,
    costIntensity: 70
  }
];

async function testScenarioRunAndVolatility(): Promise<void> {
  const outcomes = runScenario(
    {
      name: 'Moderate Market',
      marketGrowthPct: 18,
      competitivePressure: 52,
      regulatoryDrag: 30
    },
    strategies
  );

  assert.equal(outcomes.length, 2);
  assert.ok(outcomes.every((item) => item.riskIndex >= 0 && item.riskIndex <= 100));

  const volatility = scenarioVolatility(outcomes);
  assert.ok(volatility >= 0);
}

async function testStrategyRecommendation(): Promise<void> {
  const outcomes = runScenario(
    {
      name: 'Constrained Market',
      marketGrowthPct: 10,
      competitivePressure: 70,
      regulatoryDrag: 45
    },
    strategies
  );

  const recommendation = pickBestStrategy(outcomes, 'medium');
  assert.ok(recommendation);
  assert.ok(recommendation?.score !== undefined);
}

async function run(): Promise<void> {
  await testScenarioRunAndVolatility();
  await testStrategyRecommendation();
  console.log('simulation-war-engine tests passed');
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
