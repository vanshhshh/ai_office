import { namespaceKey, type TenantNamespace } from './tenant-scope';

export interface VectorRecord {
  id: string;
  vector: number[];
  metadata: Record<string, unknown>;
}

export interface VectorSearchResult {
  id: string;
  score: number;
  metadata: Record<string, unknown>;
}

function scopedRecordId(namespace: Partial<TenantNamespace>, id: string): string {
  return `${namespaceKey(namespace)}:${id}`;
}

function stripScopePrefix(input: string): string {
  const parts = input.split(':');
  if (parts.length < 3) {
    return input;
  }

  return parts.slice(2).join(':');
}

function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length === 0 || b.length === 0 || a.length !== b.length) {
    return 0;
  }

  let dotProduct = 0;
  let magA = 0;
  let magB = 0;

  for (let index = 0; index < a.length; index += 1) {
    dotProduct += a[index] * b[index];
    magA += a[index] * a[index];
    magB += b[index] * b[index];
  }

  if (magA === 0 || magB === 0) {
    return 0;
  }

  return dotProduct / (Math.sqrt(magA) * Math.sqrt(magB));
}

export class InMemoryVectorDB {
  private readonly store = new Map<string, VectorRecord>();

  upsertVector(id: string, vector: number[], metadata: Record<string, unknown> = {}): VectorRecord {
    const record: VectorRecord = { id, vector, metadata };
    this.store.set(id, record);
    return record;
  }

  getVector(id: string): VectorRecord | undefined {
    return this.store.get(id);
  }

  search(vector: number[], topK = 5): VectorSearchResult[] {
    return Array.from(this.store.values())
      .map((record) => ({
        id: record.id,
        score: cosineSimilarity(record.vector, vector),
        metadata: record.metadata
      }))
      .sort((left, right) => right.score - left.score)
      .slice(0, topK);
  }

  upsertVectorScoped(
    namespace: Partial<TenantNamespace>,
    id: string,
    vector: number[],
    metadata: Record<string, unknown> = {}
  ): VectorRecord {
    const scopedId = scopedRecordId(namespace, id);
    return this.upsertVector(scopedId, vector, {
      ...metadata,
      tenantId: namespace.tenantId ?? 'public',
      workspaceId: namespace.workspaceId ?? 'default'
    });
  }

  getVectorScoped(namespace: Partial<TenantNamespace>, id: string): VectorRecord | undefined {
    return this.getVector(scopedRecordId(namespace, id));
  }

  searchScoped(
    namespace: Partial<TenantNamespace>,
    vector: number[],
    topK = 5
  ): VectorSearchResult[] {
    const prefix = `${namespaceKey(namespace)}:`;
    return Array.from(this.store.values())
      .filter((record) => record.id.startsWith(prefix))
      .map((record) => ({
        id: stripScopePrefix(record.id),
        score: cosineSimilarity(record.vector, vector),
        metadata: record.metadata
      }))
      .sort((left, right) => right.score - left.score)
      .slice(0, topK);
  }

  listScoped(namespace: Partial<TenantNamespace>): VectorRecord[] {
    const prefix = `${namespaceKey(namespace)}:`;
    return Array.from(this.store.values())
      .filter((record) => record.id.startsWith(prefix))
      .map((record) => ({
        ...record,
        id: stripScopePrefix(record.id)
      }));
  }
}
