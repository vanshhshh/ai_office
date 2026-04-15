export type UniversalMode = 'qa' | 'research' | 'creative' | 'coding' | 'consulting';
export type RiskLevel = 'low' | 'medium' | 'high';

export interface UniversalRequest {
  query: string;
  preferredMode?: UniversalMode;
  context?: string[];
  constraints?: {
    budgetLimit?: number;
    deadlineHours?: number;
    complianceSensitive?: boolean;
  };
}

export interface IntentClassification {
  mode: UniversalMode;
  confidence: number;
  complexity: 'simple' | 'moderate' | 'complex';
  riskLevel: RiskLevel;
  reasoning: string[];
}

export interface WorkPlanStep {
  step: string;
  owner: string;
  tool: 'reasoning' | 'analysis' | 'design' | 'coding' | 'execution';
  expectedOutput: string;
}

export interface UniversalPlan {
  classification: IntentClassification;
  steps: WorkPlanStep[];
  outputFormat: 'answer' | 'report' | 'spec' | 'code' | 'strategy_memo';
  escalationRequired: boolean;
}

export interface UniversalRunResult {
  plan: UniversalPlan;
  draftResponse: string;
  qualityScore: number;
  needsRevision: boolean;
}

function normalized(query: string): string {
  return query.trim().toLowerCase();
}

function includesAny(input: string, terms: string[]): boolean {
  return terms.some((term) => input.includes(term));
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function detectComplexity(query: string): 'simple' | 'moderate' | 'complex' {
  const length = query.length;
  if (length >= 220) {
    return 'complex';
  }

  if (length >= 90) {
    return 'moderate';
  }

  return 'simple';
}

export function classifyIntent(request: UniversalRequest): IntentClassification {
  if (request.preferredMode) {
    return {
      mode: request.preferredMode,
      confidence: 0.92,
      complexity: detectComplexity(request.query),
      riskLevel: request.constraints?.complianceSensitive ? 'high' : 'low',
      reasoning: ['Preferred mode provided by caller']
    };
  }

  const query = normalized(request.query);
  const reasoning: string[] = [];

  let mode: UniversalMode = 'qa';
  let confidence = 0.68;

  if (includesAny(query, ['code', 'api', 'debug', 'typescript', 'bug', 'refactor'])) {
    mode = 'coding';
    confidence = 0.88;
    reasoning.push('Detected software engineering intent');
  } else if (includesAny(query, ['research', 'analyze', 'compare', 'market', 'benchmark'])) {
    mode = 'research';
    confidence = 0.84;
    reasoning.push('Detected analytical/research intent');
  } else if (includesAny(query, ['write', 'script', 'copy', 'creative', 'headline'])) {
    mode = 'creative';
    confidence = 0.81;
    reasoning.push('Detected content/creative intent');
  } else if (includesAny(query, ['strategy', 'plan', 'roadmap', 'go-to-market', 'pricing'])) {
    mode = 'consulting';
    confidence = 0.83;
    reasoning.push('Detected strategic consulting intent');
  } else {
    reasoning.push('Defaulting to general Q&A intent');
  }

  const complexity = detectComplexity(request.query);
  const riskLevel: RiskLevel = request.constraints?.complianceSensitive
    ? 'high'
    : mode === 'research' || mode === 'consulting'
    ? 'medium'
    : 'low';

  return {
    mode,
    confidence,
    complexity,
    riskLevel,
    reasoning
  };
}

function defaultSteps(mode: UniversalMode): WorkPlanStep[] {
  switch (mode) {
    case 'coding':
      return [
        {
          step: 'Clarify technical constraints and acceptance criteria',
          owner: 'universal-intelligence',
          tool: 'analysis',
          expectedOutput: 'Problem specification'
        },
        {
          step: 'Design implementation approach and edge-case handling',
          owner: 'universal-intelligence',
          tool: 'design',
          expectedOutput: 'Implementation plan'
        },
        {
          step: 'Produce code-first response with validation notes',
          owner: 'universal-intelligence',
          tool: 'coding',
          expectedOutput: 'Code solution and checks'
        }
      ];
    case 'research':
      return [
        {
          step: 'Define research scope and key questions',
          owner: 'universal-intelligence',
          tool: 'analysis',
          expectedOutput: 'Research frame'
        },
        {
          step: 'Synthesize evidence and trade-offs',
          owner: 'universal-intelligence',
          tool: 'reasoning',
          expectedOutput: 'Findings with implications'
        },
        {
          step: 'Deliver structured recommendations',
          owner: 'universal-intelligence',
          tool: 'execution',
          expectedOutput: 'Actionable report'
        }
      ];
    case 'creative':
      return [
        {
          step: 'Extract audience, objective, and tone requirements',
          owner: 'universal-intelligence',
          tool: 'analysis',
          expectedOutput: 'Creative brief'
        },
        {
          step: 'Generate multiple idea directions',
          owner: 'universal-intelligence',
          tool: 'design',
          expectedOutput: 'Concept set'
        },
        {
          step: 'Assemble final high-clarity output',
          owner: 'universal-intelligence',
          tool: 'execution',
          expectedOutput: 'Polished creative draft'
        }
      ];
    case 'consulting':
      return [
        {
          step: 'Frame business objective and constraints',
          owner: 'universal-intelligence',
          tool: 'analysis',
          expectedOutput: 'Decision frame'
        },
        {
          step: 'Evaluate strategic options and risk',
          owner: 'universal-intelligence',
          tool: 'reasoning',
          expectedOutput: 'Options matrix'
        },
        {
          step: 'Recommend prioritized roadmap',
          owner: 'universal-intelligence',
          tool: 'execution',
          expectedOutput: 'Strategy memo'
        }
      ];
    case 'qa':
      return [
        {
          step: 'Identify direct user ask',
          owner: 'universal-intelligence',
          tool: 'analysis',
          expectedOutput: 'Question framing'
        },
        {
          step: 'Provide concise answer and caveats',
          owner: 'universal-intelligence',
          tool: 'execution',
          expectedOutput: 'Final answer'
        }
      ];
  }
}

export function buildUniversalPlan(request: UniversalRequest): UniversalPlan {
  const classification = classifyIntent(request);
  const steps = defaultSteps(classification.mode);

  const outputFormat: UniversalPlan['outputFormat'] =
    classification.mode === 'coding'
      ? 'code'
      : classification.mode === 'research'
      ? 'report'
      : classification.mode === 'consulting'
      ? 'strategy_memo'
      : classification.mode === 'creative'
      ? 'spec'
      : 'answer';

  const escalationRequired =
    classification.riskLevel === 'high' ||
    (request.constraints?.budgetLimit !== undefined && request.constraints.budgetLimit < 5000);

  return {
    classification,
    steps,
    outputFormat,
    escalationRequired
  };
}

export function generateDraftResponse(plan: UniversalPlan, request: UniversalRequest): string {
  const stepSummary = plan.steps.map((step, index) => `${index + 1}. ${step.step}`).join(' | ');

  return [
    `Mode: ${plan.classification.mode}`,
    `Complexity: ${plan.classification.complexity}`,
    `Risk: ${plan.classification.riskLevel}`,
    `Execution: ${stepSummary}`,
    `Response: Prepared structured output for query -> ${request.query}`
  ].join('\n');
}

export function scoreResponseQuality(input: {
  plan: UniversalPlan;
  draftResponse: string;
  request: UniversalRequest;
}): number {
  let score = 70;

  if (input.plan.classification.confidence >= 0.85) {
    score += 8;
  }

  if (input.plan.steps.length >= 3) {
    score += 6;
  }

  if (input.request.context && input.request.context.length > 0) {
    score += 6;
  }

  if (input.plan.escalationRequired) {
    score -= 8;
  }

  if (input.draftResponse.length < 120) {
    score -= 10;
  }

  return clamp(score, 0, 100);
}

export function runUniversalIntelligence(request: UniversalRequest): UniversalRunResult {
  const plan = buildUniversalPlan(request);
  const draftResponse = generateDraftResponse(plan, request);
  const qualityScore = scoreResponseQuality({
    plan,
    draftResponse,
    request
  });

  return {
    plan,
    draftResponse,
    qualityScore,
    needsRevision: qualityScore < 72
  };
}