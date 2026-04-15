import {
  boundaryForLevel,
  evaluateToolkitEligibility,
  requiredToolkitsForEngine
} from './autonomy-levels';
import type { AgentProfile } from './agent-registry';
import { inferToolkitsForAgent, type ExternalToolProvider } from './composio-tool-provider';

export interface TenantTokenState {
  monthlyTokenAllowance: number;
  tokensConsumedThisMonth: number;
  projectedTokensForRun: number;
}

export interface TenantConcurrencyState {
  maxConcurrentRuns: number;
  activeConcurrentRuns: number;
}

export interface ExecutionGuardInput {
  agent: AgentProfile;
  estimatedCost: number;
  requiresGoalMutation: boolean;
  requiresBudgetReallocation: boolean;
  oversightLocked: boolean;
  externalActionsRequired?: boolean;
  connectedToolkits?: string[];
  tokenState?: TenantTokenState;
  concurrencyState?: TenantConcurrencyState;
}

export interface GuardDecision {
  allowed: boolean;
  reason: string;
}

export interface ExecutionResult {
  step: string;
  status: 'executed' | 'blocked';
  reason: string;
}

export interface ExternalActionExecutionInput {
  step: string;
  guardInput: ExecutionGuardInput;
  provider: ExternalToolProvider;
  tenantId: string;
  workspaceId: string;
  toolSlug: string;
  arguments: Record<string, unknown>;
  connectedAccountId?: string;
  toolkits?: string[];
  allowedTools?: string[];
  version?: string;
  retries?: number;
  retryDelayMs?: number;
}

export interface ExternalActionExecutionResult extends ExecutionResult {
  provider?: 'composio';
  toolSlug?: string;
  payload?: Record<string, unknown>;
}

export function evaluateExecutionGuards(input: ExecutionGuardInput): GuardDecision {
  if (input.oversightLocked) {
    return { allowed: false, reason: 'Oversight console lock is active' };
  }

  if (input.concurrencyState) {
    const { activeConcurrentRuns, maxConcurrentRuns } = input.concurrencyState;
    if (activeConcurrentRuns >= maxConcurrentRuns) {
      return { allowed: false, reason: 'Tenant concurrency guard reached max active runs' };
    }
  }

  if (input.tokenState) {
    const projectedTotal =
      input.tokenState.tokensConsumedThisMonth + input.tokenState.projectedTokensForRun;
    if (projectedTotal > input.tokenState.monthlyTokenAllowance) {
      return { allowed: false, reason: 'Tenant token allowance exceeded for projected run' };
    }
  }

  if (input.estimatedCost > input.agent.maxCostPerRun) {
    return { allowed: false, reason: 'Estimated cost exceeds agent max cost per run' };
  }

  const boundary = boundaryForLevel(input.agent.autonomyLevel);

  if (!boundary.canExecute) {
    return { allowed: false, reason: 'Autonomy level is advisory-only' };
  }

  if (input.externalActionsRequired) {
    const toolkitGate = evaluateToolkitEligibility({
      engineId: input.agent.id,
      connectedToolkits: input.connectedToolkits ?? []
    });
    if (!toolkitGate.allowed) {
      return {
        allowed: false,
        reason: toolkitGate.reason
      };
    }
  }

  if (input.requiresBudgetReallocation && !boundary.canReallocateBudget) {
    return { allowed: false, reason: 'Agent cannot reallocate budget at current autonomy level' };
  }

  if (input.requiresGoalMutation && !boundary.canModifyGoals) {
    return { allowed: false, reason: 'Agent cannot modify goals at current autonomy level' };
  }

  return { allowed: true, reason: 'Execution guards passed' };
}

export function executeAgentStep(step: string, input: ExecutionGuardInput): ExecutionResult {
  const decision = evaluateExecutionGuards(input);

  if (!decision.allowed) {
    return {
      step,
      status: 'blocked',
      reason: decision.reason
    };
  }

  return {
    step,
    status: 'executed',
    reason: 'Step executed under active guardrails'
  };
}

export async function executeExternalActionStep(
  input: ExternalActionExecutionInput
): Promise<ExternalActionExecutionResult> {
  const decision = evaluateExecutionGuards({
    ...input.guardInput,
    externalActionsRequired: true
  });
  if (!decision.allowed) {
    return {
      step: input.step,
      status: 'blocked',
      reason: decision.reason
    };
  }

  const requiredToolkits = requiredToolkitsForEngine(input.guardInput.agent.id);
  const inferredToolkits = input.provider.inferToolkits(input.guardInput.agent.id);
  const toolkits =
    input.toolkits ??
    (inferredToolkits.length > 0 ? inferredToolkits : requiredToolkits);
  const toolContext = await input.provider.getTools({
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    agentId: input.guardInput.agent.id,
    toolkits,
    allowedTools: input.allowedTools
  });

  if (toolContext.tools.length === 0) {
    return {
      step: input.step,
      status: 'blocked',
      reason: 'No composio tools available for tenant and requested toolkits'
    };
  }

  const attempts = Math.max(1, input.retries ?? 3);
  const retryDelayMs = Math.max(0, input.retryDelayMs ?? 250);
  let execution = await input.provider.execute({
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    toolSlug: input.toolSlug,
    arguments: input.arguments,
    connectedAccountId: input.connectedAccountId,
    version: input.version,
    actionType: input.step,
    objectiveId:
      typeof input.arguments.objectiveId === 'string'
        ? input.arguments.objectiveId
        : undefined,
    engineId: input.guardInput.agent.id,
    agentId: input.guardInput.agent.id,
    priority: 'high',
    executionMode: 'real',
    source: 'external_action'
  });
  let attempt = 1;

  while (!execution.successful && attempt < attempts) {
    if (retryDelayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
    }

    execution = await input.provider.execute({
      tenantId: input.tenantId,
      workspaceId: input.workspaceId,
      toolSlug: input.toolSlug,
      arguments: input.arguments,
      connectedAccountId: input.connectedAccountId,
      version: input.version,
      actionType: input.step,
      objectiveId:
        typeof input.arguments.objectiveId === 'string'
          ? input.arguments.objectiveId
          : undefined,
      engineId: input.guardInput.agent.id,
      agentId: input.guardInput.agent.id,
      priority: 'high',
      executionMode: 'real',
      source: 'external_action'
    });
    attempt += 1;
  }

  if (!execution.successful) {
    return {
      step: input.step,
      status: 'blocked',
      reason: `${execution.error ?? 'Composio tool execution failed'} (attempts=${attempt})`,
      provider: execution.provider,
      toolSlug: execution.toolSlug,
      payload: execution.data
    };
  }

  return {
    step: input.step,
    status: 'executed',
    reason: 'External action executed through Composio tool provider',
    provider: execution.provider,
    toolSlug: execution.toolSlug,
    payload: execution.data
  };
}
