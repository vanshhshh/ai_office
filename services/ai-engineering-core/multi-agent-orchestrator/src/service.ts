import {
  createComposioToolProvider,
  type ExternalToolProvider
} from '../../../../packages/agent-framework/src';

export interface AgentCandidate {
  id: string;
  capabilities: string[];
  autonomyLevel: 1 | 2 | 3 | 4;
  confidence: number;
  currentLoad: number;
  estimatedCost: number;
  enabled: boolean;
}

export interface OrchestrationInput {
  objectiveId: string;
  objective: string;
  requiredCapability: string;
  maxBudget: number;
  candidates: AgentCandidate[];
  externalActions?: {
    tenantId: string;
    workspaceId: string;
    toolkits?: string[];
    allowedTools?: string[];
  };
}

export interface OrchestrationResult {
  status: 'assigned' | 'blocked';
  selectedAgentId?: string;
  reason: string;
  estimatedCost: number;
  externalToolContext?: {
    tenantId: string;
    workspaceId: string;
    toolkits: string[];
    toolCount: number;
  };
}

let externalToolProvider: ExternalToolProvider = createComposioToolProvider();

export function setExternalToolProvider(provider?: ExternalToolProvider): void {
  if (provider) {
    externalToolProvider = provider;
    return;
  }

  externalToolProvider = createComposioToolProvider();
}

function scoreCandidate(candidate: AgentCandidate): number {
  const normalizedLoad = Math.min(1, Math.max(0, candidate.currentLoad));
  return (
    candidate.autonomyLevel * 0.35 +
    candidate.confidence * 0.45 +
    (1 - normalizedLoad) * 0.2
  );
}

export function orchestrateObjective(input: OrchestrationInput): OrchestrationResult {
  const eligible = input.candidates.filter((candidate) => {
    if (!candidate.enabled) {
      return false;
    }

    if (!candidate.capabilities.includes(input.requiredCapability)) {
      return false;
    }

    if (candidate.estimatedCost > input.maxBudget) {
      return false;
    }

    return true;
  });

  if (eligible.length === 0) {
    return {
      status: 'blocked',
      reason: 'No eligible agent found for required capability and budget constraints',
      estimatedCost: 0
    };
  }

  const selected = [...eligible].sort((left, right) => {
    const scoreDelta = scoreCandidate(right) - scoreCandidate(left);
    if (scoreDelta !== 0) {
      return scoreDelta;
    }

    return left.estimatedCost - right.estimatedCost;
  })[0];

  return {
    status: 'assigned',
    selectedAgentId: selected.id,
    reason: 'Best candidate selected by capability, confidence, and load scoring',
    estimatedCost: selected.estimatedCost
  };
}

export async function orchestrateObjectiveWithTools(
  input: OrchestrationInput
): Promise<OrchestrationResult> {
  const base = orchestrateObjective(input);
  if (base.status === 'blocked' || !input.externalActions) {
    return base;
  }

  const loaded = await externalToolProvider.getTools({
    tenantId: input.externalActions.tenantId,
    workspaceId: input.externalActions.workspaceId,
    agentId: base.selectedAgentId,
    toolkits: input.externalActions.toolkits,
    allowedTools: input.externalActions.allowedTools
  });

  if (loaded.tools.length === 0) {
    return {
      ...base,
      status: 'blocked',
      reason: 'No tenant-scoped external tools available for requested action'
    };
  }

  return {
    ...base,
    reason: `${base.reason} and external tool context loaded`,
    externalToolContext: {
      tenantId: loaded.tenantId,
      workspaceId: loaded.workspaceId,
      toolkits: loaded.toolkits,
      toolCount: loaded.tools.length
    }
  };
}
