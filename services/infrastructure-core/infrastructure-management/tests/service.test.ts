import assert from 'node:assert/strict';
import {
  assessBackupRisk,
  generateInfraActions,
  summarizeApiHealth
} from '../src/service';

async function testInfraActionsAndHealthSummary(): Promise<void> {
  const telemetry = [
    {
      serviceName: 'api-gateway',
      cpuPct: 82,
      memoryPct: 84,
      errorRate: 0.015,
      latencyP95Ms: 700,
      availabilityPct: 99.8
    },
    {
      serviceName: 'worker',
      cpuPct: 22,
      memoryPct: 30,
      errorRate: 0.005,
      latencyP95Ms: 180,
      availabilityPct: 99.95
    }
  ];

  const actions = generateInfraActions(telemetry);
  assert.equal(actions.length, 2);
  assert.ok(actions.some((action) => action.action === 'scale_up'));
  assert.ok(actions.some((action) => action.action === 'scale_down'));

  const health = summarizeApiHealth(telemetry);
  assert.equal(health.totalServices, 2);
  assert.equal(health.healthyServices + health.degradedServices + health.unhealthyServices, 2);
}

async function testBackupRiskAssessment(): Promise<void> {
  const backup = assessBackupRisk([
    {
      system: 'postgres',
      lastBackupHoursAgo: 30,
      verifiedRestore: false
    },
    {
      system: 'redis',
      lastBackupHoursAgo: 4,
      verifiedRestore: true
    }
  ]);

  assert.ok(backup.riskScore > 0);
  assert.equal(backup.issues.length >= 1, true);
}

async function run(): Promise<void> {
  await testInfraActionsAndHealthSummary();
  await testBackupRiskAssessment();
  console.log('infrastructure-management tests passed');
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
