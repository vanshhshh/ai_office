import assert from 'node:assert/strict';
import { getActivePromptVariant } from '../../../../packages/agent-framework/src';
import {
  buildPromptVariants,
  runPromptABTest,
  runWeeklyPromptAutoUpgrade,
  runPromptOptimizationCycle,
  scorePromptQuality
} from '../src/service';

async function testVariantsAreGenerated(): Promise<void> {
  const variants = buildPromptVariants({
    caseId: 'case-001',
    objective: 'Produce grounded financial summary',
    systemPrompt: 'You are a finance analysis assistant.',
    userPrompt: 'Summarize quarterly variance with risks.',
    contextDocs: ['Q1 report', 'Q2 report', 'Q3 report']
  });

  assert.ok(variants.variantA.prompt.includes('Objective:'));
  assert.ok(variants.variantB.prompt.includes('Context:'));
}

async function testPromptScoringAndABOutput(): Promise<void> {
  const variants = buildPromptVariants({
    caseId: 'case-002',
    objective: 'Generate policy-safe legal response',
    systemPrompt: 'You are a legal assistant.',
    userPrompt: 'Draft a compliant response for vendor dispute.',
    contextDocs: ['policy doc', 'vendor contract']
  });

  const quality = scorePromptQuality(variants.variantA.prompt);
  assert.ok(quality.finalScore >= 0 && quality.finalScore <= 100);

  const ab = runPromptABTest(variants);
  assert.ok(['A', 'B', 'tie'].includes(ab.winner));
}

async function testOptimizationCycleReturnsUpgradesArray(): Promise<void> {
  const cycle = runPromptOptimizationCycle({
    caseId: 'case-003',
    objective: 'Design robust prompt with low hallucination risk',
    systemPrompt: 'You are an enterprise operations copilot.',
    userPrompt: 'Suggest a rollout checklist.',
    contextDocs: ['runbook', 'incident template', 'SLA policy']
  });

  assert.ok(cycle.variants.variantA.prompt.length > 0);
  assert.ok(Array.isArray(cycle.upgrades));
}

async function testWeeklyAutoUpgradeAppliesWinningVariant(): Promise<void> {
  const result = await runWeeklyPromptAutoUpgrade({
    tenantId: 'tenant-a',
    workspaceId: 'workspace-prompts',
    agentId: 'prompt-intelligence',
    promptKey: 'enterprise_summary',
    caseData: {
      caseId: 'case-004',
      objective: 'Summarize enterprise KPI drift with low hallucination risk',
      systemPrompt: 'You are a strict enterprise analyst.',
      userPrompt: 'Prepare a concise weekly drift report.',
      contextDocs: ['kpi dashboard', 'incident tracker', 'budget summary']
    }
  });

  assert.equal(result.autoApplied, true);
  assert.ok(['A', 'B', 'tie'].includes(result.winner));
  assert.ok(result.appliedPrompt.length > 0);

  const active = getActivePromptVariant({
    tenantId: 'tenant-a',
    workspaceId: 'workspace-prompts',
    agentId: 'prompt-intelligence',
    promptKey: 'enterprise_summary'
  });
  assert.ok(active);
  assert.equal(active?.variantId, result.appliedVariantId);
}

async function run(): Promise<void> {
  await testVariantsAreGenerated();
  await testPromptScoringAndABOutput();
  await testOptimizationCycleReturnsUpgradesArray();
  await testWeeklyAutoUpgradeAppliesWinningVariant();
  console.log('prompt-intelligence tests passed');
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
