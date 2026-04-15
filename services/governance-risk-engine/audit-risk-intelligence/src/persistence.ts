import {
  PostgresStateStore,
  withRlsScope,
  type SqlClient
} from '../../../../packages/persistence-backplane/src';
import type { ImmutableAuditRecord } from './immutable-archive';
import type { AuditEvent, AuditPersistenceAdapter } from './service';

export class AuditPostgresPersistenceAdapter implements AuditPersistenceAdapter {
  private readonly store: PostgresStateStore;

  constructor(private readonly client: SqlClient) {
    this.store = new PostgresStateStore(client);
  }

  async appendAuditEvent(event: AuditEvent): Promise<void> {
    await this.store.appendAuditEvent(
      {
        tenantId: event.tenantId,
        workspaceId: event.workspaceId
      },
      {
        id: event.id,
        tenantId: event.tenantId,
        workspaceId: event.workspaceId,
        agentId: event.agentId,
        objectiveId: event.objectiveId,
        action: event.action,
        status: event.status,
        riskImpact: event.riskImpact
      }
    );
  }

  async appendImmutableRecord(record: ImmutableAuditRecord): Promise<void> {
    await withRlsScope(
      this.client,
      {
        tenantId: record.tenantId,
        workspaceId: record.workspaceId
      },
      async () => {
        await this.client.query(
          `insert into immutable_audit_archive (
            id, tenant_id, workspace_id, objective_id, event_id, payload_hash, previous_hash, chain_hash, object_key, created_at
          ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9, now())`,
          [
            record.id,
            record.tenantId,
            record.workspaceId,
            record.objectiveId,
            record.eventId,
            record.payloadHash,
            record.previousHash,
            record.chainHash,
            record.objectKey
          ]
        );
      }
    );
  }
}

export function createAuditPostgresPersistenceAdapter(client: SqlClient): AuditPostgresPersistenceAdapter {
  return new AuditPostgresPersistenceAdapter(client);
}
