import assert from 'node:assert/strict';
import {
  buildReputationSnapshot,
  detectMarketShifts,
  detectReputationRisks
} from '../src/service';

async function testReputationSnapshotAndRisks(): Promise<void> {
  const mentions = [
    {
      id: 'm1',
      source: 'news' as const,
      sentiment: -0.7,
      reach: 70000,
      topic: 'outage',
      timestamp: new Date().toISOString()
    },
    {
      id: 'm2',
      source: 'social' as const,
      sentiment: 0.4,
      reach: 12000,
      topic: 'product update',
      timestamp: new Date().toISOString()
    }
  ];

  const snapshot = buildReputationSnapshot(mentions);
  assert.ok(snapshot.reputationScore >= 0 && snapshot.reputationScore <= 100);

  const risks = detectReputationRisks(mentions);
  assert.equal(risks.length >= 1, true);
  assert.equal(risks[0].severity, 'high');
}

async function testMarketShiftDetection(): Promise<void> {
  const alerts = detectMarketShifts([
    {
      competitor: 'CompA',
      momentum: 80,
      category: 'workflow automation'
    },
    {
      competitor: 'CompB',
      momentum: 52,
      category: 'analytics'
    }
  ]);

  assert.equal(alerts.length, 1);
  assert.equal(alerts[0].urgency, 'act_now');
}

async function run(): Promise<void> {
  await testReputationSnapshotAndRisks();
  await testMarketShiftDetection();
  console.log('reputation-monitoring tests passed');
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
