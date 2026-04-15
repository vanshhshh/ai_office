import assert from 'node:assert/strict';
import {
  assessObjectiveRisk,
  configureImmutableAuditArchive,
  listAuditEvents,
  listImmutableAuditRecords,
  recordAuditEvent,
  verifyImmutableAuditChain
} from '../src/service';

function objectiveId(): string {
  return `obj-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`;
}

async function testAuditRecordingAndFiltering(): Promise<void> {
  const objective = objectiveId();

  await recordAuditEvent({
    objectiveId: objective,
    engineId: 'finance-billing',
    action: 'invoice_reconcile',
    status: 'success',
    riskImpact: 8
  });

  await recordAuditEvent({
    objectiveId: objective,
    engineId: 'security-zero-trust',
    action: 'incident_review',
    status: 'warning',
    riskImpact: 20
  });

  const events = listAuditEvents(objective);
  assert.equal(events.length, 2);
}

async function testRiskAssessmentEscalation(): Promise<void> {
  const objective = objectiveId();

  await recordAuditEvent({
    objectiveId: objective,
    engineId: 'compliance-legal',
    action: 'policy_check',
    status: 'failure',
    riskImpact: 45
  });

  await recordAuditEvent({
    objectiveId: objective,
    engineId: 'security-zero-trust',
    action: 'breach_indicator',
    status: 'warning',
    riskImpact: 22
  });

  const risk = assessObjectiveRisk(objective);
  assert.ok(risk.totalRisk >= 50);
  assert.equal(risk.requiresEscalation, true);
  assert.ok(['elevated', 'critical'].includes(risk.status));
}

async function testTenantScopedAuditIsolation(): Promise<void> {
  const objective = objectiveId();

  await recordAuditEvent({
    objectiveId: objective,
    engineId: 'compliance-legal',
    tenantId: 'tenant-a',
    workspaceId: 'workspace-1',
    action: 'tenant_a_policy_check',
    status: 'warning',
    riskImpact: 10
  });
  await recordAuditEvent({
    objectiveId: objective,
    engineId: 'compliance-legal',
    tenantId: 'tenant-b',
    workspaceId: 'workspace-1',
    action: 'tenant_b_policy_check',
    status: 'failure',
    riskImpact: 40
  });

  const tenantAEvents = listAuditEvents(objective, {
    tenantId: 'tenant-a',
    workspaceId: 'workspace-1'
  });
  const tenantBEvents = listAuditEvents(objective, {
    tenantId: 'tenant-b',
    workspaceId: 'workspace-1'
  });

  assert.equal(tenantAEvents.length, 1);
  assert.equal(tenantBEvents.length, 1);
  assert.equal(tenantAEvents[0]?.tenantId, 'tenant-a');
  assert.equal(tenantBEvents[0]?.tenantId, 'tenant-b');
}

async function testImmutableAuditHashChain(): Promise<void> {
  const objective = objectiveId();
  await recordAuditEvent({
    objectiveId: objective,
    engineId: 'audit-risk-intelligence',
    tenantId: 'tenant-chain',
    workspaceId: 'workspace-1',
    action: 'chain_event_1',
    status: 'success',
    riskImpact: 3
  });

  await recordAuditEvent({
    objectiveId: objective,
    engineId: 'audit-risk-intelligence',
    tenantId: 'tenant-chain',
    workspaceId: 'workspace-1',
    action: 'chain_event_2',
    status: 'warning',
    riskImpact: 5
  });

  const records = listImmutableAuditRecords({
    tenantId: 'tenant-chain',
    workspaceId: 'workspace-1'
  });
  assert.equal(records.length >= 2, true);
  assert.equal(verifyImmutableAuditChain({
    tenantId: 'tenant-chain',
    workspaceId: 'workspace-1'
  }), true);
}

async function testImmutableWriterIntegration(): Promise<void> {
  let writes = 0;
  configureImmutableAuditArchive({
    async writeObject(input): Promise<void> {
      writes += 1;
      assert.equal(input.lockMode, 'COMPLIANCE');
      assert.match(input.key, /tenant-worm\/workspace-1/);
      assert.equal(input.contentType, 'application/json');
    }
  });

  await recordAuditEvent({
    objectiveId: objectiveId(),
    engineId: 'audit-risk-intelligence',
    tenantId: 'tenant-worm',
    workspaceId: 'workspace-1',
    action: 'worm_archive_write',
    status: 'success',
    riskImpact: 2
  });

  assert.equal(writes >= 1, true);
  configureImmutableAuditArchive(undefined);
}

async function run(): Promise<void> {
  await testAuditRecordingAndFiltering();
  await testRiskAssessmentEscalation();
  await testTenantScopedAuditIsolation();
  await testImmutableAuditHashChain();
  await testImmutableWriterIntegration();
  console.log('audit-risk-intelligence tests passed');
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
