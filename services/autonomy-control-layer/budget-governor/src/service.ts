export interface BudgetScope {
  tenantId: string;
  workspaceId: string;
  agentId: string;
}

export interface BudgetPolicy {
  engineId: string;
  tenantId: string;
  workspaceId: string;
  agentId: string;
  monthlyCeiling: number;
  currency: string;
  warningThresholdPct: number;
}

export interface SpendRecord {
  engineId: string;
  tenantId: string;
  workspaceId: string;
  agentId: string;
  amount: number;
  objectiveId?: string;
  note?: string;
  timestamp: string;
}

export interface BudgetState extends BudgetPolicy {
  spent: number;
  remaining: number;
}

export interface BudgetDecision {
  allowed: boolean;
  remainingAfter: number;
  reason: string;
}

export interface BudgetPersistenceAdapter {
  upsertBudgetState(state: BudgetState): Promise<void> | void;
  appendSpend(record: SpendRecord): Promise<void> | void;
}

const policies = new Map<string, BudgetPolicy>();
const spends: SpendRecord[] = [];
let budgetPersistenceAdapter: BudgetPersistenceAdapter | undefined;
const DEFAULT_SCOPE = {
  tenantId: 'public',
  workspaceId: 'default'
};

function strictRuntime(): boolean {
  return process.env.AI_OFFICE_ENFORCE_REAL_MODE === 'true';
}

function normalizeScope(scope?: Partial<BudgetScope>): BudgetScope {
  if (strictRuntime() && (!scope?.tenantId || !scope?.workspaceId)) {
    throw new Error('Budget scope requires tenantId and workspaceId in production runtime');
  }

  return {
    tenantId: scope?.tenantId ?? DEFAULT_SCOPE.tenantId,
    workspaceId: scope?.workspaceId ?? DEFAULT_SCOPE.workspaceId,
    agentId: scope?.agentId ?? 'unassigned-agent'
  };
}

function policyKey(engineId: string, scope?: Partial<BudgetScope>): string {
  const normalized = normalizeScope(scope);
  return `${normalized.tenantId}:${normalized.workspaceId}:${engineId}`;
}

function nowIso(): string {
  return new Date().toISOString();
}

function persistBudgetState(state: BudgetState | undefined): void {
  if (!budgetPersistenceAdapter || !state) {
    if (strictRuntime() && state) {
      throw new Error('Budget persistence adapter is required in production runtime');
    }
    return;
  }

  void budgetPersistenceAdapter.upsertBudgetState(state);
}

function persistSpend(record: SpendRecord): void {
  if (!budgetPersistenceAdapter) {
    if (strictRuntime()) {
      throw new Error('Budget persistence adapter is required in production runtime');
    }
    return;
  }

  void budgetPersistenceAdapter.appendSpend(record);
}

export function setBudgetPersistenceAdapter(adapter?: BudgetPersistenceAdapter): void {
  budgetPersistenceAdapter = adapter;
}

function currentSpent(engineId: string, scope?: Partial<BudgetScope>): number {
  const normalized = normalizeScope(scope);
  return spends
    .filter(
      (record) =>
        record.engineId === engineId &&
        record.tenantId === normalized.tenantId &&
        record.workspaceId === normalized.workspaceId
    )
    .reduce((sum, record) => sum + record.amount, 0);
}

export function configureBudget(
  policy: Omit<BudgetPolicy, 'warningThresholdPct' | 'tenantId' | 'workspaceId' | 'agentId'> & {
    warningThresholdPct?: number;
    tenantId?: string;
    workspaceId?: string;
    agentId?: string;
  }
): BudgetState {
  const scope = normalizeScope({
    tenantId: policy.tenantId,
    workspaceId: policy.workspaceId,
    agentId: policy.agentId ?? policy.engineId
  });
  const normalized: BudgetPolicy = {
    engineId: policy.engineId,
    tenantId: scope.tenantId,
    workspaceId: scope.workspaceId,
    agentId: scope.agentId,
    monthlyCeiling: policy.monthlyCeiling,
    currency: policy.currency,
    warningThresholdPct: policy.warningThresholdPct ?? 0.8
  };

  policies.set(policyKey(normalized.engineId, normalized), normalized);
  const state = getBudgetState(normalized.engineId, normalized)!;
  persistBudgetState(state);
  return state;
}

export function getBudgetState(engineId: string, scope?: Partial<BudgetScope>): BudgetState | undefined {
  const policy = policies.get(policyKey(engineId, scope));
  if (!policy) {
    return undefined;
  }

  const spent = currentSpent(engineId, policy);
  return {
    ...policy,
    spent,
    remaining: Math.max(0, policy.monthlyCeiling - spent)
  };
}

export function checkBudget(engineId: string, proposedAmount: number, scope?: Partial<BudgetScope>): BudgetDecision {
  const state = getBudgetState(engineId, scope);
  if (!state) {
    return {
      allowed: false,
      remainingAfter: 0,
      reason: `No budget policy configured for ${engineId}`
    };
  }

  const remainingAfter = state.remaining - proposedAmount;
  if (remainingAfter < 0) {
    return {
      allowed: false,
      remainingAfter,
      reason: 'Budget ceiling exceeded'
    };
  }

  return {
    allowed: true,
    remainingAfter,
    reason: 'Budget check passed'
  };
}

export function commitSpend(input: {
  engineId: string;
  tenantId?: string;
  workspaceId?: string;
  agentId?: string;
  amount: number;
  objectiveId?: string;
  note?: string;
}): BudgetState | undefined {
  const scope = normalizeScope({
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    agentId: input.agentId ?? input.engineId
  });
  const decision = checkBudget(input.engineId, input.amount, scope);
  if (!decision.allowed) {
    return undefined;
  }

  const spendRecord: SpendRecord = {
    engineId: input.engineId,
    tenantId: scope.tenantId,
    workspaceId: scope.workspaceId,
    agentId: scope.agentId,
    amount: input.amount,
    objectiveId: input.objectiveId,
    note: input.note,
    timestamp: nowIso()
  };
  spends.push(spendRecord);
  persistSpend(spendRecord);

  const state = getBudgetState(input.engineId, scope);
  persistBudgetState(state);
  return state;
}

export function listBudgetStates(scope?: Partial<BudgetScope>): BudgetState[] {
  const states = Array.from(policies.keys())
    .map((key) => {
      const [tenantId, workspaceId, ...engineParts] = key.split(':');
      const engineId = engineParts.join(':');
      return getBudgetState(engineId, {
        tenantId,
        workspaceId
      });
    })
    .filter((state): state is BudgetState => state !== undefined);

  if (!scope) {
    return states;
  }

  const normalized = normalizeScope(scope);
  return states.filter((state) => {
    if (state.tenantId !== normalized.tenantId) {
      return false;
    }

    if (state.workspaceId !== normalized.workspaceId) {
      return false;
    }

    if (scope.agentId && state.agentId !== scope.agentId) {
      return false;
    }

    return true;
  });
}

export function listSpends(engineId?: string, scope?: Partial<BudgetScope>): SpendRecord[] {
  const normalized = scope ? normalizeScope(scope) : undefined;
  return spends.filter((record) => {
    if (engineId && record.engineId !== engineId) {
      return false;
    }

    if (!normalized) {
      return true;
    }

    if (record.tenantId !== normalized.tenantId) {
      return false;
    }

    if (record.workspaceId !== normalized.workspaceId) {
      return false;
    }

    if (scope?.agentId && record.agentId !== scope.agentId) {
      return false;
    }

    return true;
  });
}

export function forecastMonthlyBurn(engineId: string, scope?: Partial<BudgetScope>): number | undefined {
  const engineSpends = listSpends(engineId, scope);
  if (engineSpends.length === 0) {
    return 0;
  }

  const total = engineSpends.reduce((sum, record) => sum + record.amount, 0);
  const daysObserved = Math.max(1, Math.ceil(engineSpends.length / 2));
  const dailyAverage = total / daysObserved;
  return dailyAverage * 30;
}
