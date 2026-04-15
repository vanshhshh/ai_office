import {
  PostgresStateStore,
  type SqlClient
} from '../../../../packages/persistence-backplane/src';
import type { GoalDefinition, GoalPersistenceAdapter } from './service';

export class GoalPostgresPersistenceAdapter implements GoalPersistenceAdapter {
  constructor(private readonly store: PostgresStateStore) {}

  async upsertGoal(goal: GoalDefinition): Promise<void> {
    await this.store.upsertGoal(
      {
        tenantId: goal.tenantId,
        workspaceId: goal.workspaceId
      },
      {
        id: goal.id,
        tenantId: goal.tenantId,
        workspaceId: goal.workspaceId,
        agentId: goal.agentId,
        ownerEngineId: goal.ownerEngineId,
        title: goal.title,
        comparator: goal.comparator,
        targetValue: goal.targetValue,
        currentValue: goal.currentValue,
        escalationThresholdPct: goal.escalationThresholdPct,
        budgetCeiling: goal.budgetCeiling,
        status: goal.status
      }
    );
  }
}

export function createGoalPostgresPersistenceAdapter(client: SqlClient): GoalPostgresPersistenceAdapter {
  return new GoalPostgresPersistenceAdapter(new PostgresStateStore(client));
}
