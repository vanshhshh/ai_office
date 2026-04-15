import type { AgentProfile } from './agent-registry';

export interface RoutingRequest {
  objective: string;
  requiredCapability: string;
  maxCostPerRun?: number;
  tenantId?: string;
  workspaceId?: string;
}

export function routeAgentTask(
  request: RoutingRequest,
  candidates: AgentProfile[]
): AgentProfile | null {
  const eligible = candidates.filter((candidate) => {
    if (!candidate.enabled) {
      return false;
    }

    if (!candidate.capabilities.includes(request.requiredCapability)) {
      return false;
    }

    if (request.tenantId && candidate.tenantId !== request.tenantId) {
      return false;
    }

    if (request.workspaceId && candidate.workspaceId !== request.workspaceId) {
      return false;
    }

    if (
      typeof request.maxCostPerRun === 'number' &&
      candidate.maxCostPerRun > request.maxCostPerRun
    ) {
      return false;
    }

    return true;
  });

  if (eligible.length === 0) {
    return null;
  }

  return eligible.sort((a, b) => {
    if (a.autonomyLevel !== b.autonomyLevel) {
      return b.autonomyLevel - a.autonomyLevel;
    }

    return a.maxCostPerRun - b.maxCostPerRun;
  })[0];
}
