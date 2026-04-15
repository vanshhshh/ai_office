import assert from 'node:assert/strict';
import {
  assignRoles,
  assessSecurityEvents,
  checkAgentPermission,
  evaluateAccess,
  getTenantEncryptionKey,
  hasRole,
  registerAgentPermissionScope,
  registerTenantEncryptionKey
} from '../src/service';

async function testAccessDecisions(): Promise<void> {
  const blocked = evaluateAccess({
    actorId: 'user-1',
    role: 'ops_analyst',
    resource: 'claims-ledger',
    action: 'read',
    dataClassification: 'restricted',
    mfaVerified: true,
    deviceTrusted: true
  });

  assert.equal(blocked.allowed, false);
  assert.match(blocked.reason, /security_admin/);

  const allowed = evaluateAccess({
    actorId: 'sec-admin',
    role: 'security_admin',
    resource: 'audit-trail',
    action: 'read',
    dataClassification: 'internal',
    mfaVerified: true,
    deviceTrusted: true
  });

  assert.equal(allowed.allowed, true);
  assert.ok(allowed.riskScore < 65);

  const override = evaluateAccess({
    actorId: 'exec-admin',
    role: 'super_admin',
    resource: 'restricted-vault',
    action: 'delete',
    dataClassification: 'restricted',
    mfaVerified: false,
    deviceTrusted: false,
    adminOverride: true
  });

  assert.equal(override.allowed, true);
  assert.equal(override.riskScore, 0);
}

async function testEventAssessment(): Promise<void> {
  const assessment = assessSecurityEvents([
    {
      eventId: 'evt-1',
      actorId: 'svc-1',
      type: 'auth_failure',
      severity: 'medium',
      timestamp: new Date().toISOString()
    },
    {
      eventId: 'evt-2',
      actorId: 'svc-2',
      type: 'data_exfil_attempt',
      severity: 'critical',
      timestamp: new Date().toISOString()
    }
  ]);

  assert.ok(assessment.incidentScore > 0);
  assert.ok(['watch', 'incident', 'breach', 'normal'].includes(assessment.level));
  if (assessment.level === 'incident' || assessment.level === 'breach') {
    assert.equal(assessment.requiresIsolation, true);
  }
}

async function testTenantSecurityPrimitives(): Promise<void> {
  assignRoles({
    tenantId: 'tenant-a',
    userId: 'user-42',
    roles: ['workspace_admin', 'billing_admin']
  });
  assert.equal(hasRole('tenant-a', 'user-42', 'billing_admin'), true);
  assert.equal(hasRole('tenant-a', 'user-42', 'security_admin'), false);

  const key = registerTenantEncryptionKey({
    tenantId: 'tenant-a',
    keyVersion: 'v3',
    kmsProvider: 'aws-kms'
  });
  assert.equal(key.tenantId, 'tenant-a');
  assert.equal(getTenantEncryptionKey('tenant-a')?.keyVersion, 'v3');

  registerAgentPermissionScope({
    tenantId: 'tenant-a',
    workspaceId: 'workspace-1',
    agentId: 'paid-ads',
    allowedResources: ['campaigns', 'budgets'],
    allowedActions: ['read', 'write']
  });

  const allowed = checkAgentPermission({
    tenantId: 'tenant-a',
    workspaceId: 'workspace-1',
    agentId: 'paid-ads',
    resource: 'campaigns',
    action: 'write'
  });
  assert.equal(allowed.allowed, true);

  const blocked = checkAgentPermission({
    tenantId: 'tenant-a',
    workspaceId: 'workspace-1',
    agentId: 'paid-ads',
    resource: 'audit-trail',
    action: 'delete'
  });
  assert.equal(blocked.allowed, false);
}

async function run(): Promise<void> {
  await testAccessDecisions();
  await testEventAssessment();
  await testTenantSecurityPrimitives();
  console.log('security-zero-trust tests passed');
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
