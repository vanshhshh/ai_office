import {
  PostgresStateStore,
  type SqlClient
} from '../../../packages/persistence-backplane/src';
import type {
  IntegrationScope,
  IntegrationsPersistenceAdapter,
  TenantIntegrationRecord
} from './service';
import type { CustomApiKeyRecord } from '../../../packages/composio-integration/src';

export class IntegrationsPostgresPersistenceAdapter
  implements IntegrationsPersistenceAdapter
{
  private readonly store: PostgresStateStore;

  constructor(client: SqlClient) {
    this.store = new PostgresStateStore(client);
  }

  async upsertConnection(record: TenantIntegrationRecord): Promise<void> {
    await this.store.upsertTenantIntegration(
      {
        tenantId: record.tenantId,
        workspaceId: record.workspaceId
      },
      {
        tenantId: record.tenantId,
        workspaceId: record.workspaceId,
        toolkitSlug: record.toolkitSlug,
        connectionId: record.connectionId,
        composioUserId: record.userId,
        authConfigId: record.authConfigId,
        status: record.status,
        scopes: record.scopes,
        connectedAt: record.connectedAt
      }
    );
  }

  async listConnections(scope: IntegrationScope): Promise<TenantIntegrationRecord[]> {
    const rows = await this.store.listTenantIntegrations(scope);
    return rows.map((row) => ({
      tenantId: row.tenantId,
      workspaceId: row.workspaceId,
      userId: row.composioUserId,
      toolkitSlug: row.toolkitSlug,
      connectionId: row.connectionId,
      status: row.status as TenantIntegrationRecord['status'],
      scopes: row.scopes,
      authConfigId: row.authConfigId,
      connectedAt: row.connectedAt,
      updatedAt: row.connectedAt
    }));
  }

  deleteConnection(scope: IntegrationScope, connectionId: string): Promise<void> {
    return this.store.deleteTenantIntegration(scope, connectionId);
  }

  async upsertCustomApiKey(record: CustomApiKeyRecord): Promise<void> {
    await this.store.upsertTenantCustomApiKey(
      {
        tenantId: record.tenantId,
        workspaceId: record.workspaceId
      },
      {
        tenantId: record.tenantId,
        workspaceId: record.workspaceId,
        integrationSlug: record.integrationSlug,
        label: record.label,
        keyRef: record.keyRef,
        maskedKey: record.maskedKey,
        status: record.status
      }
    );
  }

  async listCustomApiKeys(scope: IntegrationScope): Promise<CustomApiKeyRecord[]> {
    const rows = await this.store.listTenantCustomApiKeys(scope);
    const timestamp = new Date().toISOString();
    return rows.map((row) => ({
      tenantId: row.tenantId,
      workspaceId: row.workspaceId,
      integrationSlug: row.integrationSlug,
      label: row.label,
      keyRef: row.keyRef,
      maskedKey: row.maskedKey,
      status: row.status,
      createdAt: row.createdAt ?? timestamp,
      updatedAt: row.updatedAt ?? timestamp
    }));
  }

  deleteCustomApiKey(scope: IntegrationScope, integrationSlug: string): Promise<void> {
    return this.store.deleteTenantCustomApiKey(scope, integrationSlug);
  }
}

export function createIntegrationsPostgresPersistenceAdapter(
  client: SqlClient
): IntegrationsPostgresPersistenceAdapter {
  return new IntegrationsPostgresPersistenceAdapter(client);
}
