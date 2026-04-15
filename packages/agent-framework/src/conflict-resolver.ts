export interface CandidateDecision {
  agentId: string;
  priority: number;
  confidence: number;
  estimatedValue: number;
  estimatedCost: number;
}

export function resolveConflict(decisions: CandidateDecision[]): CandidateDecision | null {
  if (decisions.length === 0) {
    return null;
  }

  return [...decisions].sort((a, b) => {
    if (a.priority !== b.priority) {
      return b.priority - a.priority;
    }

    if (a.confidence !== b.confidence) {
      return b.confidence - a.confidence;
    }

    const aEfficiency = a.estimatedCost === 0 ? a.estimatedValue : a.estimatedValue / a.estimatedCost;
    const bEfficiency = b.estimatedCost === 0 ? b.estimatedValue : b.estimatedValue / b.estimatedCost;
    return bEfficiency - aEfficiency;
  })[0];
}