import { createHash } from 'node:crypto';
import type { AuditEvent, AuditScope } from './service';

export interface ImmutableAuditRecord {
  id: string;
  tenantId: string;
  workspaceId: string;
  objectiveId: string;
  eventId: string;
  payloadHash: string;
  previousHash: string;
  chainHash: string;
  timestamp: string;
  objectKey: string;
}

export interface WormArchiveWriteInput {
  key: string;
  body: string;
  contentType: string;
  lockMode: 'COMPLIANCE' | 'GOVERNANCE';
  retainUntil: Date;
  metadata: Record<string, string>;
}

export interface WormArchiveWriter {
  writeObject(input: WormArchiveWriteInput): Promise<void>;
}

function hash(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

function keyForEvent(event: AuditEvent): string {
  const date = event.timestamp.slice(0, 10);
  return `${event.tenantId}/${event.workspaceId}/${date}/${event.id}.json`;
}

export function verifyImmutableChain(records: ImmutableAuditRecord[]): boolean {
  let previousHash = 'GENESIS';
  for (const record of records) {
    const expected = hash(`${previousHash}:${record.payloadHash}:${record.eventId}`);
    if (record.chainHash !== expected) {
      return false;
    }

    previousHash = record.chainHash;
  }

  return true;
}

export class HashChainAuditArchive {
  private readonly records: ImmutableAuditRecord[] = [];
  private writer?: WormArchiveWriter;
  private retentionDays = 3650;

  constructor(writer?: WormArchiveWriter) {
    this.writer = writer;
  }

  configureWriter(writer?: WormArchiveWriter, retentionDays = 3650): void {
    this.writer = writer;
    this.retentionDays = retentionDays;
  }

  private latestRecord(scope: { tenantId: string; workspaceId: string }): ImmutableAuditRecord | undefined {
    for (let index = this.records.length - 1; index >= 0; index -= 1) {
      const record = this.records[index]!;
      if (record.tenantId === scope.tenantId && record.workspaceId === scope.workspaceId) {
        return record;
      }
    }

    return undefined;
  }

  async append(event: AuditEvent): Promise<ImmutableAuditRecord> {
    const payload = JSON.stringify(event);
    const payloadHash = hash(payload);
    const previousScoped = this.latestRecord({
      tenantId: event.tenantId,
      workspaceId: event.workspaceId
    });
    const previousHash = previousScoped ? previousScoped.chainHash : 'GENESIS';
    const chainHash = hash(`${previousHash}:${payloadHash}:${event.id}`);

    const record: ImmutableAuditRecord = {
      id: `imm-${event.id}`,
      tenantId: event.tenantId,
      workspaceId: event.workspaceId,
      objectiveId: event.objectiveId,
      eventId: event.id,
      payloadHash,
      previousHash,
      chainHash,
      timestamp: event.timestamp,
      objectKey: keyForEvent(event)
    };

    this.records.push(record);

    if (this.writer) {
      const retainUntil = new Date(Date.now() + this.retentionDays * 24 * 60 * 60 * 1000);
      await this.writer.writeObject({
        key: record.objectKey,
        body: JSON.stringify({
          event,
          immutableRecord: record
        }),
        contentType: 'application/json',
        lockMode: 'COMPLIANCE',
        retainUntil,
        metadata: {
          tenant_id: event.tenantId,
          workspace_id: event.workspaceId,
          objective_id: event.objectiveId,
          chain_hash: record.chainHash
        }
      });
    }

    return record;
  }

  list(scope?: Partial<AuditScope>): ImmutableAuditRecord[] {
    return this.records.filter((record) => {
      if (!scope) {
        return true;
      }

      if (scope.tenantId && scope.tenantId !== record.tenantId) {
        return false;
      }

      if (scope.workspaceId && scope.workspaceId !== record.workspaceId) {
        return false;
      }

      return true;
    });
  }

  latestHash(scope?: Partial<AuditScope>): string | undefined {
    const scoped = this.list(scope);
    if (scoped.length === 0) {
      return undefined;
    }

    return scoped[scoped.length - 1]!.chainHash;
  }

  verify(scope?: Partial<AuditScope>): boolean {
    if (scope) {
      return verifyImmutableChain(this.list(scope));
    }

    const groups = new Map<string, ImmutableAuditRecord[]>();
    for (const record of this.records) {
      const key = `${record.tenantId}:${record.workspaceId}`;
      const existing = groups.get(key) ?? [];
      existing.push(record);
      groups.set(key, existing);
    }

    for (const records of groups.values()) {
      if (!verifyImmutableChain(records)) {
        return false;
      }
    }

    return true;
  }
}

export interface S3ObjectLockClient {
  putObject(input: {
    Bucket: string;
    Key: string;
    Body: string;
    ContentType: string;
    ObjectLockMode: 'COMPLIANCE' | 'GOVERNANCE';
    ObjectLockRetainUntilDate: Date;
    Metadata: Record<string, string>;
  }): Promise<unknown>;
}

export class S3WormArchiveWriter implements WormArchiveWriter {
  constructor(
    private readonly client: S3ObjectLockClient,
    private readonly bucket: string
  ) {}

  async writeObject(input: WormArchiveWriteInput): Promise<void> {
    await this.client.putObject({
      Bucket: this.bucket,
      Key: input.key,
      Body: input.body,
      ContentType: input.contentType,
      ObjectLockMode: input.lockMode,
      ObjectLockRetainUntilDate: input.retainUntil,
      Metadata: input.metadata
    });
  }
}
