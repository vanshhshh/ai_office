import assert from 'node:assert/strict';
import {
  getObjectiveTimeline,
  getObjectiveTimelineScoped,
  linkEntities,
  listDecisionRecords,
  recordDecision,
  recordOutcome
} from '../src/service';

function objectiveId(): string {
  return `obj-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`;
}

async function testTimelineAssembly(): Promise<void> {
  const objective = objectiveId();
  const decision = recordDecision({
    objectiveId: objective,
    engineId: 'executive-orchestrator',
    summary: 'Routed campaign objective',
    estimatedCost: 10_000
  });

  recordOutcome({
    decisionId: decision.id,
    objectiveId: objective,
    success: true,
    kpiDelta: 8,
    note: 'Executed successfully'
  });

  linkEntities(objective, decision.id, 'goal_decision');

  const timeline = getObjectiveTimeline(objective);
  assert.equal(timeline.decisions.length, 1);
  assert.equal(timeline.outcomes.length, 1);
  assert.equal(timeline.relations.length >= 1, true);
}

async function testDecisionListing(): Promise<void> {
  const decisions = listDecisionRecords();
  assert.equal(Array.isArray(decisions), true);
}

async function testTenantScopedTimelineIsolation(): Promise<void> {
  const objective = objectiveId();
  const tenantADecision = recordDecision({
    objectiveId: objective,
    engineId: 'executive-orchestrator',
    tenantId: 'tenant-a',
    workspaceId: 'workspace-1',
    summary: 'Tenant A decision',
    estimatedCost: 8_000
  });
  const tenantBDecision = recordDecision({
    objectiveId: objective,
    engineId: 'executive-orchestrator',
    tenantId: 'tenant-b',
    workspaceId: 'workspace-1',
    summary: 'Tenant B decision',
    estimatedCost: 9_000
  });

  recordOutcome({
    decisionId: tenantADecision.id,
    objectiveId: objective,
    tenantId: 'tenant-a',
    workspaceId: 'workspace-1',
    success: true,
    kpiDelta: 3,
    note: 'Tenant A result'
  });
  recordOutcome({
    decisionId: tenantBDecision.id,
    objectiveId: objective,
    tenantId: 'tenant-b',
    workspaceId: 'workspace-1',
    success: true,
    kpiDelta: 2,
    note: 'Tenant B result'
  });

  linkEntities(objective, tenantADecision.id, 'goal_decision', {
    tenantId: 'tenant-a',
    workspaceId: 'workspace-1'
  });
  linkEntities(objective, tenantBDecision.id, 'goal_decision', {
    tenantId: 'tenant-b',
    workspaceId: 'workspace-1'
  });

  const tenantATimeline = getObjectiveTimelineScoped(objective, {
    tenantId: 'tenant-a',
    workspaceId: 'workspace-1'
  });
  const tenantBTimeline = getObjectiveTimelineScoped(objective, {
    tenantId: 'tenant-b',
    workspaceId: 'workspace-1'
  });

  assert.equal(tenantATimeline.decisions.length, 1);
  assert.equal(tenantATimeline.decisions[0]?.tenantId, 'tenant-a');
  assert.equal(tenantBTimeline.decisions.length, 1);
  assert.equal(tenantBTimeline.decisions[0]?.tenantId, 'tenant-b');
}

async function run(): Promise<void> {
  await testTimelineAssembly();
  await testDecisionListing();
  await testTenantScopedTimelineIsolation();
  console.log('knowledge-graph tests passed');
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
