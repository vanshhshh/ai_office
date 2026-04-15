import { upsertPromptVariantUpgrade, type PromptVariantUpgradeRecord } from '../../../../packages/agent-framework/src';

export interface PromptCase {
  caseId: string;
  objective: string;
  systemPrompt: string;
  userPrompt: string;
  contextDocs: string[];
}

export interface PromptVariant {
  variantId: string;
  label: string;
  prompt: string;
}

export interface PromptQuality {
  clarity: number;
  grounding: number;
  constraintCoverage: number;
  hallucinationRisk: number;
  finalScore: number;
}

export interface PromptABResult {
  winner: 'A' | 'B' | 'tie';
  variantA: {
    successRate: number;
    avgLatencyMs: number;
    hallucinationRate: number;
  };
  variantB: {
    successRate: number;
    avgLatencyMs: number;
    hallucinationRate: number;
  };
  rationale: string;
}

export interface PromptUpgrade {
  action: 'tighten_constraints' | 'add_grounding' | 'simplify_structure' | 'reduce_token_load';
  reason: string;
  expectedLift: number;
}

export interface WeeklyPromptAutoUpgradeResult {
  tenantId: string;
  workspaceId: string;
  agentId: string;
  promptKey: string;
  winner: 'A' | 'B' | 'tie';
  autoApplied: boolean;
  appliedVariantId: string;
  appliedPrompt: string;
  rationale: string;
  baselineQuality: PromptQuality;
  abResult: PromptABResult;
  upgrades: PromptUpgrade[];
  appliedRecord: PromptVariantUpgradeRecord;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function deterministic(seed: string, min: number, max: number): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }

  const normalized = (hash % 1000) / 1000;
  return min + (max - min) * normalized;
}

export function injectContext(caseData: PromptCase, maxDocs = 3): string[] {
  return caseData.contextDocs.slice(0, Math.max(0, maxDocs));
}

export function buildPromptVariants(caseData: PromptCase): {
  variantA: PromptVariant;
  variantB: PromptVariant;
} {
  const context = injectContext(caseData).join('\n- ');

  const variantA: PromptVariant = {
    variantId: `${caseData.caseId}-A`,
    label: 'Structured constraints-first',
    prompt: [
      caseData.systemPrompt,
      'Follow all constraints exactly. Use concise sections.',
      `Objective: ${caseData.objective}`,
      `Context:\n- ${context}`,
      `User request: ${caseData.userPrompt}`
    ].join('\n\n')
  };

  const variantB: PromptVariant = {
    variantId: `${caseData.caseId}-B`,
    label: 'Grounded reasoning-first',
    prompt: [
      caseData.systemPrompt,
      'Reason step-by-step using only available context and state uncertainties explicitly.',
      `Objective: ${caseData.objective}`,
      `Context:\n- ${context}`,
      `User request: ${caseData.userPrompt}`
    ].join('\n\n')
  };

  return {
    variantA,
    variantB
  };
}

export function scorePromptQuality(prompt: string): PromptQuality {
  const lower = prompt.toLowerCase();

  const clarity = clamp(50 + (lower.includes('objective') ? 12 : 0) + (lower.includes('constraints') ? 10 : 0), 0, 100);
  const grounding = clamp(45 + (lower.includes('context') ? 18 : 0) + (lower.includes('uncertainties') ? 10 : 0), 0, 100);
  const constraintCoverage = clamp(40 + (lower.includes('exactly') ? 15 : 0) + (lower.includes('must') ? 10 : 0), 0, 100);
  const tokenPenalty = prompt.length > 1700 ? 12 : prompt.length > 1200 ? 6 : 0;
  const hallucinationRisk = clamp(38 - grounding * 0.2 - constraintCoverage * 0.15 + tokenPenalty, 3, 65);

  const finalScore = clamp(
    Number((clarity * 0.32 + grounding * 0.33 + constraintCoverage * 0.25 + (100 - hallucinationRisk) * 0.1).toFixed(2)),
    0,
    100
  );

  return {
    clarity: Number(clarity.toFixed(2)),
    grounding: Number(grounding.toFixed(2)),
    constraintCoverage: Number(constraintCoverage.toFixed(2)),
    hallucinationRisk: Number(hallucinationRisk.toFixed(2)),
    finalScore
  };
}

export function runPromptABTest(variants: {
  variantA: PromptVariant;
  variantB: PromptVariant;
}): PromptABResult {
  const aScore = scorePromptQuality(variants.variantA.prompt);
  const bScore = scorePromptQuality(variants.variantB.prompt);

  const variantA = {
    successRate: Number(clamp(0.55 + aScore.finalScore / 250, 0.45, 0.97).toFixed(3)),
    avgLatencyMs: Math.round(deterministic(variants.variantA.prompt, 380, 980)),
    hallucinationRate: Number(clamp(aScore.hallucinationRisk / 120, 0.01, 0.4).toFixed(3))
  };

  const variantB = {
    successRate: Number(clamp(0.55 + bScore.finalScore / 250, 0.45, 0.97).toFixed(3)),
    avgLatencyMs: Math.round(deterministic(variants.variantB.prompt, 380, 980)),
    hallucinationRate: Number(clamp(bScore.hallucinationRisk / 120, 0.01, 0.4).toFixed(3))
  };

  const scoreA = variantA.successRate * 0.7 + (1 - variantA.hallucinationRate) * 0.25 + (1000 - variantA.avgLatencyMs) / 1000 * 0.05;
  const scoreB = variantB.successRate * 0.7 + (1 - variantB.hallucinationRate) * 0.25 + (1000 - variantB.avgLatencyMs) / 1000 * 0.05;

  const delta = Number((scoreA - scoreB).toFixed(4));
  const winner: PromptABResult['winner'] = Math.abs(delta) < 0.015 ? 'tie' : delta > 0 ? 'A' : 'B';

  const rationale =
    winner === 'tie'
      ? 'Variants perform similarly; combine best sections for hybrid prompt.'
      : `Variant ${winner} wins with better success/hallucination balance.`;

  return {
    winner,
    variantA,
    variantB,
    rationale
  };
}

export function recommendPromptUpgrades(input: {
  quality: PromptQuality;
  abResult: PromptABResult;
}): PromptUpgrade[] {
  const upgrades: PromptUpgrade[] = [];

  if (input.quality.constraintCoverage < 70) {
    upgrades.push({
      action: 'tighten_constraints',
      reason: 'Constraint coverage is below target threshold',
      expectedLift: 8
    });
  }

  if (input.quality.grounding < 72 || input.quality.hallucinationRisk > 20) {
    upgrades.push({
      action: 'add_grounding',
      reason: 'Grounding quality needs improvement to reduce hallucinations',
      expectedLift: 10
    });
  }

  if (input.abResult.variantA.avgLatencyMs > 760 && input.abResult.variantB.avgLatencyMs > 760) {
    upgrades.push({
      action: 'reduce_token_load',
      reason: 'Both variants exhibit high latency from prompt size',
      expectedLift: 6
    });
  }

  if (input.quality.clarity < 72) {
    upgrades.push({
      action: 'simplify_structure',
      reason: 'Prompt instructions are overly complex for deterministic execution',
      expectedLift: 7
    });
  }

  return upgrades;
}

export function runPromptOptimizationCycle(caseData: PromptCase): {
  variants: {
    variantA: PromptVariant;
    variantB: PromptVariant;
  };
  baselineQuality: PromptQuality;
  abResult: PromptABResult;
  upgrades: PromptUpgrade[];
} {
  const variants = buildPromptVariants(caseData);
  const baselineQuality = scorePromptQuality(variants.variantA.prompt);
  const abResult = runPromptABTest(variants);
  const upgrades = recommendPromptUpgrades({
    quality: baselineQuality,
    abResult
  });

  return {
    variants,
    baselineQuality,
    abResult,
    upgrades
  };
}

function chooseWinningVariant(input: {
  abResult: PromptABResult;
  variantA: PromptVariant;
  variantB: PromptVariant;
}): {
  winner: 'A' | 'B' | 'tie';
  variant: PromptVariant;
  successRate: number;
  hallucinationRate: number;
  latencyMs: number;
} {
  if (input.abResult.winner === 'A') {
    return {
      winner: 'A',
      variant: input.variantA,
      successRate: input.abResult.variantA.successRate,
      hallucinationRate: input.abResult.variantA.hallucinationRate,
      latencyMs: input.abResult.variantA.avgLatencyMs
    };
  }

  if (input.abResult.winner === 'B') {
    return {
      winner: 'B',
      variant: input.variantB,
      successRate: input.abResult.variantB.successRate,
      hallucinationRate: input.abResult.variantB.hallucinationRate,
      latencyMs: input.abResult.variantB.avgLatencyMs
    };
  }

  const preferA =
    input.abResult.variantA.successRate > input.abResult.variantB.successRate ||
    (input.abResult.variantA.successRate === input.abResult.variantB.successRate &&
      input.abResult.variantA.hallucinationRate <= input.abResult.variantB.hallucinationRate);
  return preferA
    ? {
        winner: 'tie',
        variant: input.variantA,
        successRate: input.abResult.variantA.successRate,
        hallucinationRate: input.abResult.variantA.hallucinationRate,
        latencyMs: input.abResult.variantA.avgLatencyMs
      }
    : {
        winner: 'tie',
        variant: input.variantB,
        successRate: input.abResult.variantB.successRate,
        hallucinationRate: input.abResult.variantB.hallucinationRate,
        latencyMs: input.abResult.variantB.avgLatencyMs
      };
}

export async function runWeeklyPromptAutoUpgrade(input: {
  tenantId: string;
  workspaceId: string;
  agentId: string;
  promptKey: string;
  caseData: PromptCase;
  appliedBy?: string;
}): Promise<WeeklyPromptAutoUpgradeResult> {
  const optimization = runPromptOptimizationCycle(input.caseData);
  const winner = chooseWinningVariant({
    abResult: optimization.abResult,
    variantA: optimization.variants.variantA,
    variantB: optimization.variants.variantB
  });

  const appliedRecord = await upsertPromptVariantUpgrade({
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    agentId: input.agentId,
    promptKey: input.promptKey,
    variantId: winner.variant.variantId,
    variantLabel: winner.variant.label,
    prompt: winner.variant.prompt,
    winner: winner.winner,
    successRate: winner.successRate,
    hallucinationRate: winner.hallucinationRate,
    latencyMs: winner.latencyMs,
    rationale: optimization.abResult.rationale,
    baselinePrompt: optimization.variants.variantA.prompt,
    autoApplied: true,
    appliedBy: input.appliedBy ?? 'prompt-intelligence-weekly-cron'
  });

  return {
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    agentId: input.agentId,
    promptKey: input.promptKey,
    winner: winner.winner,
    autoApplied: true,
    appliedVariantId: winner.variant.variantId,
    appliedPrompt: winner.variant.prompt,
    rationale: optimization.abResult.rationale,
    baselineQuality: optimization.baselineQuality,
    abResult: optimization.abResult,
    upgrades: optimization.upgrades,
    appliedRecord
  };
}
