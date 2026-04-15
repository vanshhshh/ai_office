import { recordUsage } from '../../../operations-finance-engine/saas-billing-core/src/service';

export type GoalComparator = 'gte' | 'lte';
export type GoalStatus = 'active' | 'at_risk' | 'completed' | 'paused';

export interface GoalScope {
  tenantId: string;
  workspaceId: string;
  agentId: string;
}

export interface GoalDefinition {
  id: string;
  tenantId: string;
  workspaceId: string;
  agentId: string;
  title: string;
  ownerEngineId: string;
  comparator: GoalComparator;
  targetValue: number;
  currentValue: number;
  escalationThresholdPct: number;
  budgetCeiling: number;
  status: GoalStatus;
  createdAt: string;
  updatedAt: string;
}

export interface GoalPersistenceAdapter {
  upsertGoal(goal: GoalDefinition): Promise<void> | void;
}

export interface CreateGoalInput {
  title: string;
  ownerEngineId: string;
  tenantId?: string;
  workspaceId?: string;
  agentId?: string;
  comparator: GoalComparator;
  targetValue: number;
  budgetCeiling: number;
  escalationThresholdPct?: number;
}

const goals = new Map<string, GoalDefinition>();
let goalPersistenceAdapter: GoalPersistenceAdapter | undefined;

const DEFAULT_SCOPE = {
  tenantId: 'public',
  workspaceId: 'default'
};

function strictRuntime(): boolean {
  return process.env.AI_OFFICE_ENFORCE_REAL_MODE === 'true';
}

function normalizeScope(scope?: Partial<GoalScope>): GoalScope {
  if (strictRuntime() && (!scope?.tenantId || !scope?.workspaceId)) {
    throw new Error('Goal scope requires tenantId and workspaceId in production runtime');
  }

  return {
    tenantId: scope?.tenantId ?? DEFAULT_SCOPE.tenantId,
    workspaceId: scope?.workspaceId ?? DEFAULT_SCOPE.workspaceId,
    agentId: scope?.agentId ?? 'unassigned-agent'
  };
}

function nowIso(): string {
  return new Date().toISOString();
}

function persistGoal(goal: GoalDefinition): void {
  if (!goalPersistenceAdapter) {
    if (strictRuntime()) {
      throw new Error('Goal persistence adapter is required in production runtime');
    }
    return;
  }

  void goalPersistenceAdapter.upsertGoal(goal);
}

export function setGoalPersistenceAdapter(adapter?: GoalPersistenceAdapter): void {
  goalPersistenceAdapter = adapter;
}

function isGoalCompleted(goal: GoalDefinition): boolean {
  if (goal.comparator === 'gte') {
    return goal.currentValue >= goal.targetValue;
  }

  return goal.currentValue <= goal.targetValue;
}

export function createGoal(input: CreateGoalInput): GoalDefinition {
  const scope = normalizeScope({
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    agentId: input.agentId ?? input.ownerEngineId
  });
  const id = `${scope.tenantId}:${scope.workspaceId}:${input.ownerEngineId}:${Date.now()}:${Math.random().toString(16).slice(2, 8)}`;
  const timestamp = nowIso();

  const goal: GoalDefinition = {
    id,
    tenantId: scope.tenantId,
    workspaceId: scope.workspaceId,
    agentId: scope.agentId,
    title: input.title,
    ownerEngineId: input.ownerEngineId,
    comparator: input.comparator,
    targetValue: input.targetValue,
    currentValue: 0,
    escalationThresholdPct: input.escalationThresholdPct ?? 0.6,
    budgetCeiling: input.budgetCeiling,
    status: 'active',
    createdAt: timestamp,
    updatedAt: timestamp
  };

  goals.set(goal.id, goal);
  persistGoal(goal);
  return goal;
}

function scopeMatches(goal: GoalDefinition, scope?: Partial<GoalScope>): boolean {
  if (!scope) {
    return true;
  }

  if (scope.tenantId && goal.tenantId !== scope.tenantId) {
    return false;
  }

  if (scope.workspaceId && goal.workspaceId !== scope.workspaceId) {
    return false;
  }

  if (scope.agentId && goal.agentId !== scope.agentId) {
    return false;
  }

  return true;
}

export function getGoal(goalId: string, scope?: Partial<GoalScope>): GoalDefinition | undefined {
  const goal = goals.get(goalId);
  if (!goal) {
    return undefined;
  }

  return scopeMatches(goal, scope) ? goal : undefined;
}

export function listGoals(scope?: Partial<GoalScope>): GoalDefinition[] {
  return Array.from(goals.values()).filter((goal) => scopeMatches(goal, scope));
}

export function listGoalsByTenant(tenantId: string): GoalDefinition[] {
  return listGoals({ tenantId });
}

export function pauseGoal(goalId: string, scope?: Partial<GoalScope>): GoalDefinition | undefined {
  const goal = getGoal(goalId, scope);
  if (!goal) {
    return undefined;
  }

  const updated: GoalDefinition = {
    ...goal,
    status: 'paused',
    updatedAt: nowIso()
  };

  goals.set(goal.id, updated);
  persistGoal(updated);
  return updated;
}

export function markGoalAtRisk(goalId: string, scope?: Partial<GoalScope>): GoalDefinition | undefined {
  const goal = getGoal(goalId, scope);
  if (!goal) {
    return undefined;
  }

  const updated: GoalDefinition = {
    ...goal,
    status: 'at_risk',
    updatedAt: nowIso()
  };

  goals.set(goal.id, updated);
  persistGoal(updated);
  return updated;
}

export function recordGoalKpi(goalId: string, nextValue: number, scope?: Partial<GoalScope>): GoalDefinition | undefined {
  const goal = getGoal(goalId, scope);
  if (!goal) {
    return undefined;
  }

  const updated: GoalDefinition = {
    ...goal,
    currentValue: nextValue,
    updatedAt: nowIso()
  };

  goals.set(goal.id, updated);
  persistGoal(updated);
  return evaluateGoal(goal.id, scope);
}

export function evaluateGoal(goalId: string, scope?: Partial<GoalScope>): GoalDefinition | undefined {
  const goal = getGoal(goalId, scope);
  if (!goal) {
    return undefined;
  }

  let status: GoalStatus = goal.status;

  if (status !== 'paused') {
    if (isGoalCompleted(goal)) {
      status = 'completed';
    } else {
      const progressRatio =
        goal.targetValue === 0 ? 0 : Math.abs(goal.currentValue / goal.targetValue);
      status = progressRatio < goal.escalationThresholdPct ? 'at_risk' : 'active';
    }
  }

  const updated: GoalDefinition = {
    ...goal,
    status,
    updatedAt: nowIso()
  };

  if (goal.status !== 'completed' && updated.status === 'completed') {
    recordUsage({
      tenantId: updated.tenantId,
      workspaceId: updated.workspaceId,
      metric: 'goals_completed',
      quantity: 1,
      source: 'goal-objective-engine',
      note: `Goal completed by ${updated.ownerEngineId}`,
      executionMode: 'real',
      meterToStripe: true
    });
  }

  goals.set(goal.id, updated);
  persistGoal(updated);
  return updated;
}
