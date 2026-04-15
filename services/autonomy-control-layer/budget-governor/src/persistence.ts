import {
  PostgresStateStore,
  type SqlClient
} from '../../../../packages/persistence-backplane/src';
import type {
  BudgetPersistenceAdapter,
  BudgetState,
  SpendRecord
} from './service';

export class BudgetPostgresPersistenceAdapter implements BudgetPersistenceAdapter {
  constructor(private readonly store: PostgresStateStore) {}

  async upsertBudgetState(state: BudgetState): Promise<void> {
    await this.store.upsertBudgetPolicy(
      {
        tenantId: state.tenantId,
        workspaceId: state.workspaceId
      },
      {
        tenantId: state.tenantId,
        workspaceId: state.workspaceId,
        agentId: state.agentId,
        engineId: state.engineId,
        monthlyCeiling: state.monthlyCeiling,
        warningThresholdPct: state.warningThresholdPct,
        currency: state.currency
      }
    );
  }

  async appendSpend(record: SpendRecord): Promise<void> {
    await this.store.appendSpend(
      {
        tenantId: record.tenantId,
        workspaceId: record.workspaceId
      },
      {
        id: `${record.engineId}:${record.timestamp}:${Math.random().toString(16).slice(2, 8)}`,
        tenantId: record.tenantId,
        workspaceId: record.workspaceId,
        agentId: record.agentId,
        engineId: record.engineId,
        amount: record.amount,
        objectiveId: record.objectiveId,
        note: record.note
      }
    );
  }
}

export function createBudgetPostgresPersistenceAdapter(client: SqlClient): BudgetPostgresPersistenceAdapter {
  return new BudgetPostgresPersistenceAdapter(new PostgresStateStore(client));
}
