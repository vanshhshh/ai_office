import type {
  ToolkitCriticalityOverridePersistenceAdapter,
  ToolkitCriticalityOverrideRecord
} from '../../agent-framework/src/toolkit-criticality-map';
import { PostgresStateStore } from './postgres-store';
import type { SqlClient } from './postgres-rls';

export class PostgresToolkitCriticalityOverrideAdapter
  implements ToolkitCriticalityOverridePersistenceAdapter
{
  private readonly store: PostgresStateStore;

  constructor(client: SqlClient) {
    this.store = new PostgresStateStore(client);
  }

  async upsertOverride(record: ToolkitCriticalityOverrideRecord): Promise<void> {
    await this.store.upsertToolkitCriticalityOverride(
      {
        tenantId: record.tenantId,
        workspaceId: record.workspaceId
      },
      {
        tenantId: record.tenantId,
        workspaceId: record.workspaceId,
        agentId: record.agentId,
        toolkitSlug: record.toolkitSlug,
        level: record.level,
        updatedBy: record.updatedBy,
        updatedAt: record.updatedAt
      }
    );
  }

  async listOverrides(scope: {
    tenantId: string;
    workspaceId: string;
    agentId?: string;
  }): Promise<ToolkitCriticalityOverrideRecord[]> {
    const rows = await this.store.listToolkitCriticalityOverrides(scope);
    const timestamp = new Date().toISOString();
    return rows.map((row) => ({
      tenantId: row.tenantId,
      workspaceId: row.workspaceId,
      agentId: row.agentId,
      toolkitSlug: row.toolkitSlug,
      level: row.level,
      updatedBy: row.updatedBy,
      updatedAt: row.updatedAt ?? timestamp
    }));
  }

  async deleteOverride(input: {
    tenantId: string;
    workspaceId: string;
    agentId: string;
    toolkitSlug: string;
  }): Promise<void> {
    await this.store.deleteToolkitCriticalityOverride(
      {
        tenantId: input.tenantId,
        workspaceId: input.workspaceId
      },
      {
        agentId: input.agentId,
        toolkitSlug: input.toolkitSlug
      }
    );
  }
}

export function createPostgresToolkitCriticalityOverrideAdapter(
  client: SqlClient
): PostgresToolkitCriticalityOverrideAdapter {
  return new PostgresToolkitCriticalityOverrideAdapter(client);
}
