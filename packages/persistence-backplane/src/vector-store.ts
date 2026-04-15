import type { TenantScope } from './types';

export interface VectorPoint {
  id: string;
  vector: number[];
  payload: Record<string, unknown>;
}

export interface VectorSearchResult {
  id: string;
  score: number;
  payload: Record<string, unknown>;
}

export interface VectorClientAdapter {
  upsert(collection: string, points: VectorPoint[]): Promise<void>;
  query(input: {
    collection: string;
    vector: number[];
    topK: number;
    filter: Record<string, unknown>;
  }): Promise<VectorSearchResult[]>;
}

export function buildVectorTenantFilter(scope: TenantScope): Record<string, unknown> {
  return {
    must: [
      { key: 'tenant_id', match: { value: scope.tenantId } },
      { key: 'workspace_id', match: { value: scope.workspaceId } }
    ]
  };
}

export class TenantVectorNamespaceStore {
  constructor(
    private readonly client: VectorClientAdapter,
    private readonly collection: string
  ) {}

  async upsert(scope: TenantScope, id: string, vector: number[], payload: Record<string, unknown> = {}): Promise<void> {
    await this.client.upsert(this.collection, [
      {
        id: `${scope.tenantId}:${scope.workspaceId}:${id}`,
        vector,
        payload: {
          ...payload,
          tenant_id: scope.tenantId,
          workspace_id: scope.workspaceId,
          source_id: id
        }
      }
    ]);
  }

  async search(scope: TenantScope, vector: number[], topK = 5): Promise<VectorSearchResult[]> {
    return this.client.query({
      collection: this.collection,
      vector,
      topK,
      filter: buildVectorTenantFilter(scope)
    });
  }
}
