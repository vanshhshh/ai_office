import assert from 'node:assert/strict';
import {
  buildUniversalPlan,
  classifyIntent,
  runUniversalIntelligence
} from '../src/service';

async function testIntentClassificationForCoding(): Promise<void> {
  const classification = classifyIntent({
    query: 'Debug this TypeScript API bug and refactor the route handler.'
  });

  assert.equal(classification.mode, 'coding');
  assert.equal(classification.riskLevel, 'low');
  assert.ok(classification.confidence >= 0.85);
}

async function testPlanEscalationWhenComplianceSensitive(): Promise<void> {
  const plan = buildUniversalPlan({
    query: 'Build a medical data analysis recommendation memo.',
    constraints: {
      complianceSensitive: true,
      budgetLimit: 20_000
    }
  });

  assert.equal(plan.classification.riskLevel, 'high');
  assert.equal(plan.escalationRequired, true);
}

async function testRunProducesDraftAndQualityScore(): Promise<void> {
  const result = runUniversalIntelligence({
    query: 'Create a GTM strategy for a new B2B SaaS product in India.',
    context: ['ICP: SMB SaaS', 'Budget: 25L INR', 'Timeline: 90 days']
  });

  assert.ok(result.draftResponse.includes('Mode:'));
  assert.ok(result.qualityScore >= 0 && result.qualityScore <= 100);
  assert.equal(result.plan.steps.length >= 2, true);
}

async function run(): Promise<void> {
  await testIntentClassificationForCoding();
  await testPlanEscalationWhenComplianceSensitive();
  await testRunProducesDraftAndQualityScore();
  console.log('universal-intelligence tests passed');
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
