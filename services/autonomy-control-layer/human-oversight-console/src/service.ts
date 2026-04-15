export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';

export interface OversightRequest {
  engineId: string;
  objectiveId: string;
  action: string;
  estimatedCost: number;
  riskLevel: RiskLevel;
}

export interface OversightDecision {
  allowed: boolean;
  requiresHumanApproval: boolean;
  reason: string;
}

export interface OversightState {
  emergencyStop: boolean;
  blockedEngines: string[];
  approvalCostThreshold: number;
}

const blockedEngines = new Set<string>();
let emergencyStop = false;
let approvalCostThreshold = 20000;

export function setEmergencyStop(enabled: boolean): OversightState {
  emergencyStop = enabled;
  return getOversightState();
}

export function blockEngine(engineId: string): OversightState {
  blockedEngines.add(engineId);
  return getOversightState();
}

export function unblockEngine(engineId: string): OversightState {
  blockedEngines.delete(engineId);
  return getOversightState();
}

export function setApprovalCostThreshold(nextThreshold: number): OversightState {
  approvalCostThreshold = Math.max(0, nextThreshold);
  return getOversightState();
}

export function evaluateOversight(request: OversightRequest): OversightDecision {
  if (emergencyStop) {
    return {
      allowed: false,
      requiresHumanApproval: true,
      reason: 'Global emergency stop is active'
    };
  }

  if (blockedEngines.has(request.engineId)) {
    return {
      allowed: false,
      requiresHumanApproval: true,
      reason: `Engine ${request.engineId} is blocked by oversight`
    };
  }

  if (request.riskLevel === 'critical' || request.riskLevel === 'high') {
    return {
      allowed: false,
      requiresHumanApproval: true,
      reason: 'High-risk actions require manual approval'
    };
  }

  if (request.estimatedCost >= approvalCostThreshold) {
    return {
      allowed: false,
      requiresHumanApproval: true,
      reason: 'Cost threshold exceeded for autonomous execution'
    };
  }

  return {
    allowed: true,
    requiresHumanApproval: false,
    reason: 'Oversight gate passed'
  };
}

export function getOversightState(): OversightState {
  return {
    emergencyStop,
    blockedEngines: Array.from(blockedEngines),
    approvalCostThreshold
  };
}