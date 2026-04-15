import assert from 'node:assert/strict';
import {
  getAutonomyThrottleState,
  getSloSnapshot,
  recordActionExecution,
  recordCycleExecution,
  resetObservabilityForTests,
  shouldPauseNonCriticalAgent,
  withTelemetrySpan
} from '../src';

async function testSloAndThrottleActivation(): Promise<void> {
  resetObservabilityForTests();

  const scope = {
    tenantId: 'tenant-observe-a',
    workspaceId: 'workspace-observe-a',
    agentId: 'design-ux',
    objectiveId: 'objective-1',
    actionType: 'external_call'
  };

  for (let index = 0; index < 8; index += 1) {
    recordActionExecution({
      ...scope,
      executionMode: 'real',
      success: true,
      durationMs: 200
    });
  }

  for (let index = 0; index < 3; index += 1) {
    recordActionExecution({
      ...scope,
      executionMode: 'fallback',
      success: false,
      durationMs: 250,
      error: 'fallback channel unavailable'
    });
  }

  const snapshot = getSloSnapshot({
    tenantId: scope.tenantId,
    workspaceId: scope.workspaceId
  });
  assert.equal(snapshot.totals.actions, 11);
  assert.equal(snapshot.status.autoThrottle, 'active');
  assert.ok(snapshot.fallbackRate > 0.2);
  assert.ok(snapshot.errorRate > 0.15);

  const throttle = getAutonomyThrottleState({
    tenantId: scope.tenantId,
    workspaceId: scope.workspaceId
  });
  assert.equal(throttle.pauseNonCriticalAgents, true);

  const blocked = shouldPauseNonCriticalAgent({
    tenantId: scope.tenantId,
    workspaceId: scope.workspaceId,
    agentId: 'design-ux',
    isCriticalAgent: false
  });
  assert.equal(blocked.paused, true);

  const allowed = shouldPauseNonCriticalAgent({
    tenantId: scope.tenantId,
    workspaceId: scope.workspaceId,
    agentId: 'fullstack-dev',
    isCriticalAgent: true
  });
  assert.equal(allowed.paused, false);
}

async function testCycleMetricsAndSpans(): Promise<void> {
  resetObservabilityForTests();

  const scope = {
    tenantId: 'tenant-observe-b',
    workspaceId: 'workspace-observe-b',
    agentId: 'executive-orchestrator',
    goalId: 'goal-1',
    objectiveId: 'objective-2',
    actionType: 'cycle'
  };

  const value = await withTelemetrySpan('observability.test.span', scope, async () => 42);
  assert.equal(value, 42);

  recordCycleExecution({
    ...scope,
    durationMs: 120_000,
    costSpend: 1_200,
    realActions: 8,
    fallbackActions: 0,
    errors: 0
  });

  const snapshot = getSloSnapshot({
    tenantId: scope.tenantId,
    workspaceId: scope.workspaceId
  });
  assert.equal(snapshot.totals.cycles, 1);
  assert.equal(snapshot.meanCycleTimeSeconds, 120);
  assert.equal(snapshot.status.meanCycleTime, 'pass');
}

async function run(): Promise<void> {
  await testSloAndThrottleActivation();
  await testCycleMetricsAndSpans();
  console.log('observability-plane tests passed');
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
