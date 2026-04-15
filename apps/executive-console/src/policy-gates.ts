export type RiskLevel = 'low' | 'medium' | 'high';

export interface PolicyGateInput {
  action: string;
  riskLevel: RiskLevel;
  estimatedCost: number;
  touchesSensitiveData: boolean;
}

export interface PolicyGateDecision {
  action: string;
  gate: 'allow' | 'review' | 'deny';
  allowed: boolean;
  requiresHumanReview: boolean;
  reason: string;
}

const BLOCKED_ACTIONS = new Set<string>([
  'delete_customer_records',
  'disable_audit_logging'
]);

export function evaluatePolicyGate(input: PolicyGateInput): PolicyGateDecision {
  if (BLOCKED_ACTIONS.has(input.action)) {
    return {
      action: input.action,
      gate: 'deny',
      allowed: false,
      requiresHumanReview: true,
      reason: 'Action is explicitly blocked by compliance policy.'
    };
  }

  if (input.riskLevel === 'high') {
    return {
      action: input.action,
      gate: 'review',
      allowed: false,
      requiresHumanReview: true,
      reason: 'High-risk action requires explicit executive approval.'
    };
  }

  if (input.touchesSensitiveData && input.estimatedCost >= 50_000) {
    return {
      action: input.action,
      gate: 'review',
      allowed: false,
      requiresHumanReview: true,
      reason: 'Sensitive data with high financial exposure requires review.'
    };
  }

  return {
    action: input.action,
    gate: 'allow',
    allowed: true,
    requiresHumanReview: false,
    reason: 'Action satisfies policy thresholds.'
  };
}

export function checkPolicyGate(action: string): boolean {
  return evaluatePolicyGate({
    action,
    riskLevel: 'low',
    estimatedCost: 0,
    touchesSensitiveData: false
  }).allowed;
}
