export interface EngineMetric {
  engineId: string;
  kpiScore: number;
  reliabilityScore: number;
  costEfficiencyScore: number;
  failureRatePct: number;
}

export interface EngineEvaluation {
  engineId: string;
  compositeScore: number;
  grade: 'A' | 'B' | 'C' | 'D';
  status: 'stable' | 'watch' | 'critical';
  notes: string[];
}

export interface RegressionAlert {
  engineId: string;
  previousScore: number;
  currentScore: number;
  drop: number;
}

export interface OptimizationRecommendation {
  engineId: string;
  action: 'prompt_update' | 'model_upgrade' | 'workflow_refactor' | 'budget_rebalance';
  rationale: string;
  expectedImpact: number;
  priority: 'high' | 'medium' | 'low';
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function gradeForScore(score: number): EngineEvaluation['grade'] {
  if (score >= 85) {
    return 'A';
  }

  if (score >= 70) {
    return 'B';
  }

  if (score >= 55) {
    return 'C';
  }

  return 'D';
}

export function evaluateEngines(metrics: EngineMetric[]): EngineEvaluation[] {
  return metrics.map((metric) => {
    const reliabilityPenalty = clamp(metric.failureRatePct * 1.2, 0, 30);
    const compositeScore = clamp(
      Number(
        (
          metric.kpiScore * 0.38 +
          metric.reliabilityScore * 0.32 +
          metric.costEfficiencyScore * 0.3 -
          reliabilityPenalty
        ).toFixed(2)
      ),
      0,
      100
    );

    const notes: string[] = [];
    if (metric.failureRatePct > 5) {
      notes.push('Failure rate above recommended operating threshold');
    }

    if (metric.costEfficiencyScore < 60) {
      notes.push('Cost efficiency below target');
    }

    if (metric.reliabilityScore < 75) {
      notes.push('Reliability below resilience benchmark');
    }

    return {
      engineId: metric.engineId,
      compositeScore,
      grade: gradeForScore(compositeScore),
      status: compositeScore >= 75 ? 'stable' : compositeScore >= 58 ? 'watch' : 'critical',
      notes
    };
  });
}

export function detectRegressions(
  evaluations: EngineEvaluation[],
  previousScores: Record<string, number>,
  dropThreshold = 8
): RegressionAlert[] {
  return evaluations
    .map((evaluation) => {
      const previousScore = previousScores[evaluation.engineId];
      if (typeof previousScore !== 'number') {
        return null;
      }

      const drop = Number((previousScore - evaluation.compositeScore).toFixed(2));
      if (drop < dropThreshold) {
        return null;
      }

      return {
        engineId: evaluation.engineId,
        previousScore,
        currentScore: evaluation.compositeScore,
        drop
      };
    })
    .filter((alert): alert is RegressionAlert => alert !== null);
}

export function generateOptimizationRecommendations(
  evaluations: EngineEvaluation[],
  regressions: RegressionAlert[]
): OptimizationRecommendation[] {
  const regressionSet = new Set(regressions.map((item) => item.engineId));
  const recommendations: OptimizationRecommendation[] = [];

  for (const evaluation of evaluations) {
    if (regressionSet.has(evaluation.engineId)) {
      recommendations.push({
        engineId: evaluation.engineId,
        action: 'workflow_refactor',
        rationale: 'Recent score regression indicates operational drift',
        expectedImpact: 12,
        priority: 'high'
      });
    }

    if (evaluation.status === 'critical') {
      recommendations.push({
        engineId: evaluation.engineId,
        action: 'model_upgrade',
        rationale: 'Engine is in critical state and needs stronger capability baseline',
        expectedImpact: 15,
        priority: 'high'
      });
      continue;
    }

    if (evaluation.status === 'watch') {
      recommendations.push({
        engineId: evaluation.engineId,
        action: 'prompt_update',
        rationale: 'Targeted prompt tuning can recover execution quality',
        expectedImpact: 8,
        priority: 'medium'
      });
      recommendations.push({
        engineId: evaluation.engineId,
        action: 'budget_rebalance',
        rationale: 'Budget tuning can improve efficiency for watch-state engines',
        expectedImpact: 6,
        priority: 'low'
      });
    }
  }

  return recommendations;
}

export function portfolioScore(evaluations: EngineEvaluation[]): number {
  if (evaluations.length === 0) {
    return 0;
  }

  const avg = evaluations.reduce((sum, evaluation) => sum + evaluation.compositeScore, 0) / evaluations.length;
  return Number(avg.toFixed(2));
}