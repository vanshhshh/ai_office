export interface PromptVariantScope {
  tenantId: string;
  workspaceId: string;
  agentId: string;
  promptKey: string;
}

export interface PromptVariantUpgradeRecord extends PromptVariantScope {
  variantId: string;
  variantLabel: string;
  prompt: string;
  winner: 'A' | 'B' | 'tie';
  successRate: number;
  hallucinationRate: number;
  latencyMs: number;
  rationale: string;
  baselinePrompt?: string;
  autoApplied: boolean;
  appliedBy: string;
  updatedAt: string;
}

export interface PromptVariantPersistenceAdapter {
  upsertPromptVariant(record: PromptVariantUpgradeRecord): Promise<void> | void;
  listPromptVariants(
    scope: {
      tenantId: string;
      workspaceId: string;
      agentId?: string;
      promptKey?: string;
    }
  ): Promise<PromptVariantUpgradeRecord[]> | PromptVariantUpgradeRecord[];
}

const variantRegistry = new Map<string, PromptVariantUpgradeRecord>();
let promptVariantPersistenceAdapter: PromptVariantPersistenceAdapter | undefined;

function nowIso(): string {
  return new Date().toISOString();
}

function keyOf(input: PromptVariantScope): string {
  return `${input.tenantId}:${input.workspaceId}:${input.agentId}:${input.promptKey}`;
}

function clampRate(input: number): number {
  if (!Number.isFinite(input)) {
    return 0;
  }

  return Math.max(0, Math.min(1, Number(input.toFixed(6))));
}

export function setPromptVariantPersistenceAdapter(
  adapter?: PromptVariantPersistenceAdapter
): void {
  promptVariantPersistenceAdapter = adapter;
}

export function listPromptVariantUpgrades(scope: {
  tenantId: string;
  workspaceId: string;
  agentId?: string;
  promptKey?: string;
}): PromptVariantUpgradeRecord[] {
  return Array.from(variantRegistry.values())
    .filter((record) => {
      if (record.tenantId !== scope.tenantId || record.workspaceId !== scope.workspaceId) {
        return false;
      }
      if (scope.agentId && record.agentId !== scope.agentId) {
        return false;
      }
      if (scope.promptKey && record.promptKey !== scope.promptKey) {
        return false;
      }
      return true;
    })
    .sort((left, right) => Date.parse(right.updatedAt) - Date.parse(left.updatedAt));
}

export async function hydratePromptVariantUpgrades(scope: {
  tenantId: string;
  workspaceId: string;
  agentId?: string;
  promptKey?: string;
}): Promise<PromptVariantUpgradeRecord[]> {
  if (!promptVariantPersistenceAdapter) {
    return listPromptVariantUpgrades(scope);
  }

  const loaded = await promptVariantPersistenceAdapter.listPromptVariants(scope);
  for (const item of loaded) {
    variantRegistry.set(
      keyOf(item),
      {
        ...item,
        successRate: clampRate(item.successRate),
        hallucinationRate: clampRate(item.hallucinationRate),
        updatedAt: item.updatedAt ?? nowIso()
      }
    );
  }
  return listPromptVariantUpgrades(scope);
}

export async function upsertPromptVariantUpgrade(input: {
  tenantId: string;
  workspaceId: string;
  agentId: string;
  promptKey: string;
  variantId: string;
  variantLabel: string;
  prompt: string;
  winner: 'A' | 'B' | 'tie';
  successRate: number;
  hallucinationRate: number;
  latencyMs: number;
  rationale: string;
  baselinePrompt?: string;
  autoApplied?: boolean;
  appliedBy?: string;
}): Promise<PromptVariantUpgradeRecord> {
  const record: PromptVariantUpgradeRecord = {
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    agentId: input.agentId,
    promptKey: input.promptKey,
    variantId: input.variantId,
    variantLabel: input.variantLabel,
    prompt: input.prompt,
    winner: input.winner,
    successRate: clampRate(input.successRate),
    hallucinationRate: clampRate(input.hallucinationRate),
    latencyMs: Math.max(0, Math.floor(input.latencyMs)),
    rationale: input.rationale,
    baselinePrompt: input.baselinePrompt,
    autoApplied: input.autoApplied ?? true,
    appliedBy: input.appliedBy ?? 'prompt-intelligence-weekly-cron',
    updatedAt: nowIso()
  };

  variantRegistry.set(keyOf(record), record);
  if (promptVariantPersistenceAdapter) {
    await promptVariantPersistenceAdapter.upsertPromptVariant(record);
  }

  return record;
}

export function getActivePromptVariant(input: PromptVariantScope): PromptVariantUpgradeRecord | undefined {
  return variantRegistry.get(keyOf(input));
}

export function resolvePromptTemplate(input: PromptVariantScope & { fallbackPrompt: string }): string {
  return getActivePromptVariant(input)?.prompt ?? input.fallbackPrompt;
}
