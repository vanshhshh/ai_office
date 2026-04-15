import assert from 'node:assert/strict';
import {
  assessUnderwritingRisk,
  processClaims
} from '../src/service';

async function testUnderwritingAssessment(): Promise<void> {
  const decisions = assessUnderwritingRisk([
    {
      applicationId: 'a1',
      applicantAge: 61,
      annualIncome: 900000,
      claimHistoryCount: 3,
      requestedCoverage: 8000000
    },
    {
      applicationId: 'a2',
      applicantAge: 35,
      annualIncome: 1800000,
      claimHistoryCount: 0,
      requestedCoverage: 3000000
    }
  ]);

  assert.equal(decisions.length, 2);
  const high = decisions.find((item) => item.applicationId === 'a1');
  assert.ok(high);
  assert.ok(['high', 'medium', 'low'].includes(high?.tier ?? ''));
}

async function testClaimProcessing(): Promise<void> {
  const results = processClaims([
    {
      claimId: 'c1',
      policyId: 'p1',
      claimAmount: 600000,
      incidentType: 'accident',
      evidenceScore: 20
    },
    {
      claimId: 'c2',
      policyId: 'p2',
      claimAmount: 200000,
      incidentType: 'medical',
      evidenceScore: 88
    }
  ]);

  assert.equal(results.length, 2);
  assert.ok(results.some((item) => item.status === 'rejected' || item.status === 'manual_review'));
  assert.ok(results.some((item) => item.status === 'approved'));
}

async function run(): Promise<void> {
  await testUnderwritingAssessment();
  await testClaimProcessing();
  console.log('insurance-intelligence tests passed');
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
