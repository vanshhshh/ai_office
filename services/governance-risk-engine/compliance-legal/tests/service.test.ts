import assert from 'node:assert/strict';
import {
  evaluateCompliance,
  registerPolicyRule
} from '../src/service';

async function testPolicyViolationDetection(): Promise<void> {
  registerPolicyRule({
    name: 'Vendor spend cap',
    action: 'procure',
    maxAmount: 100_000,
    requiresLegalApproval: false,
    severity: 'high',
    enabled: true
  });

  registerPolicyRule({
    name: 'Restricted export gate',
    action: 'export_data',
    requiresLegalApproval: true,
    severity: 'critical',
    enabled: true
  });

  const decision = evaluateCompliance({
    actor: 'ops-manager',
    action: 'procure',
    amount: 125_000,
    dataClassification: 'internal',
    hasLegalApproval: false
  });

  assert.equal(decision.allowed, false);
  assert.ok(decision.violations.length >= 1);
  assert.equal(decision.requiresManualReview, true);
}

async function testRestrictedDataRequiresApproval(): Promise<void> {
  const decision = evaluateCompliance({
    actor: 'analyst',
    action: 'export_data',
    dataClassification: 'restricted',
    hasLegalApproval: false
  });

  assert.equal(decision.allowed, false);
  assert.equal(decision.severity, 'critical');
}

async function run(): Promise<void> {
  await testPolicyViolationDetection();
  await testRestrictedDataRequiresApproval();
  console.log('compliance-legal tests passed');
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
