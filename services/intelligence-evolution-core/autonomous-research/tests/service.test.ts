import assert from 'node:assert/strict';
import {
  detectCapabilityGaps,
  generateResearchBacklog,
  prioritizeExperiments,
  recommendUpgrades
} from '../src/service';

const metrics = [
  {
    capability: 'routing_precision',
    currentScore: 62,
    targetScore: 88,
    strategicImpact: 90
  },
  {
    capability: 'response_latency',
    currentScore: 74,
    targetScore: 84,
    strategicImpact: 70
  }
];

async function testGapDetectionAndBacklog(): Promise<void> {
  const gaps = detectCapabilityGaps(metrics);
  assert.equal(gaps.length, 2);
  assert.equal(gaps[0].capability, 'routing_precision');

  const backlog = generateResearchBacklog(metrics, gaps);
  assert.equal(backlog.length, 2);
  assert.ok(backlog[0].priorityScore >= backlog[1].priorityScore);
}

async function testUpgradeRecommendationsAndPrioritization(): Promise<void> {
  const gaps = detectCapabilityGaps(metrics);
  const backlog = generateResearchBacklog(metrics, gaps);
  const upgrades = recommendUpgrades(gaps, backlog);
  assert.equal(upgrades.length, 2);

  const top = prioritizeExperiments(backlog, 1);
  assert.equal(top.length, 1);
}

async function run(): Promise<void> {
  await testGapDetectionAndBacklog();
  await testUpgradeRecommendationsAndPrioritization();
  console.log('autonomous-research tests passed');
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
