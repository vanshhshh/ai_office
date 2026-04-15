import assert from 'node:assert/strict';
import {
  blockEngine,
  evaluateOversight,
  getOversightState,
  setApprovalCostThreshold,
  setEmergencyStop,
  unblockEngine
} from '../src/service';

function uniqueEngineId(): string {
  return `engine-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`;
}

async function testStandardOversightFlow(): Promise<void> {
  setEmergencyStop(false);
  setApprovalCostThreshold(20_000);

  const decision = evaluateOversight({
    engineId: uniqueEngineId(),
    objectiveId: 'obj-1',
    action: 'run-campaign',
    estimatedCost: 5_000,
    riskLevel: 'low'
  });

  assert.equal(decision.allowed, true);
}

async function testBlockingConditions(): Promise<void> {
  const blockedEngine = uniqueEngineId();
  blockEngine(blockedEngine);

  const engineBlocked = evaluateOversight({
    engineId: blockedEngine,
    objectiveId: 'obj-2',
    action: 'execute-step',
    estimatedCost: 1_000,
    riskLevel: 'low'
  });
  assert.equal(engineBlocked.allowed, false);

  const highRisk = evaluateOversight({
    engineId: uniqueEngineId(),
    objectiveId: 'obj-3',
    action: 'execute-risky-step',
    estimatedCost: 1_000,
    riskLevel: 'high'
  });
  assert.equal(highRisk.allowed, false);

  setApprovalCostThreshold(2_000);
  const highCost = evaluateOversight({
    engineId: uniqueEngineId(),
    objectiveId: 'obj-4',
    action: 'execute-expensive-step',
    estimatedCost: 5_000,
    riskLevel: 'low'
  });
  assert.equal(highCost.allowed, false);

  setEmergencyStop(true);
  const emergency = evaluateOversight({
    engineId: uniqueEngineId(),
    objectiveId: 'obj-5',
    action: 'any-action',
    estimatedCost: 100,
    riskLevel: 'low'
  });
  assert.equal(emergency.allowed, false);

  setEmergencyStop(false);
  unblockEngine(blockedEngine);
  const state = getOversightState();
  assert.equal(state.emergencyStop, false);
  assert.equal(state.blockedEngines.includes(blockedEngine), false);
}

async function run(): Promise<void> {
  await testStandardOversightFlow();
  await testBlockingConditions();
  console.log('human-oversight-console tests passed');
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
