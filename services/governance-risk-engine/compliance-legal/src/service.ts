export type RuleSeverity = 'low' | 'medium' | 'high' | 'critical';

export interface PolicyRule {
  id: string;
  name: string;
  action: string;
  maxAmount?: number;
  requiresLegalApproval: boolean;
  severity: RuleSeverity;
  enabled: boolean;
}

export interface ComplianceRequest {
  actor: string;
  action: string;
  amount?: number;
  dataClassification?: 'public' | 'internal' | 'confidential' | 'restricted';
  hasLegalApproval?: boolean;
}

export interface ComplianceDecision {
  allowed: boolean;
  violations: string[];
  requiresManualReview: boolean;
  severity: RuleSeverity;
}

const rules = new Map<string, PolicyRule>();

function worstSeverity(current: RuleSeverity, incoming: RuleSeverity): RuleSeverity {
  const rank: Record<RuleSeverity, number> = {
    low: 1,
    medium: 2,
    high: 3,
    critical: 4
  };

  return rank[incoming] > rank[current] ? incoming : current;
}

export function registerPolicyRule(input: Omit<PolicyRule, 'id'> & { id?: string }): PolicyRule {
  const rule: PolicyRule = {
    id: input.id ?? `policy-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
    name: input.name,
    action: input.action,
    maxAmount: input.maxAmount,
    requiresLegalApproval: input.requiresLegalApproval,
    severity: input.severity,
    enabled: input.enabled
  };

  rules.set(rule.id, rule);
  return rule;
}

export function listPolicyRules(): PolicyRule[] {
  return Array.from(rules.values());
}

export function evaluateCompliance(request: ComplianceRequest): ComplianceDecision {
  const applicable = listPolicyRules().filter(
    (rule) => rule.enabled && rule.action === request.action
  );

  let severity: RuleSeverity = 'low';
  const violations: string[] = [];
  let requiresManualReview = false;

  for (const rule of applicable) {
    if (typeof rule.maxAmount === 'number' && typeof request.amount === 'number' && request.amount > rule.maxAmount) {
      violations.push(`${rule.name}: amount exceeds allowed limit`);
      severity = worstSeverity(severity, rule.severity);
      requiresManualReview = true;
    }

    if (rule.requiresLegalApproval && !request.hasLegalApproval) {
      violations.push(`${rule.name}: legal approval missing`);
      severity = worstSeverity(severity, rule.severity);
      requiresManualReview = true;
    }
  }

  if (request.dataClassification === 'restricted' && !request.hasLegalApproval) {
    violations.push('Restricted data operation requires legal approval');
    severity = worstSeverity(severity, 'critical');
    requiresManualReview = true;
  }

  return {
    allowed: violations.length === 0,
    violations,
    requiresManualReview,
    severity
  };
}