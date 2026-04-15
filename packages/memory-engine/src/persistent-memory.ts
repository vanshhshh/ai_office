import {
  TenantGraphStore,
  TenantRedisSessionStore,
  TenantVectorNamespaceStore,
  type GraphClientAdapter,
  type RedisClientAdapter,
  type TenantScope,
  type VectorClientAdapter
} from '../../persistence-backplane/src';

export class PersistentSessionMemory {
  private readonly redis: TenantRedisSessionStore;

  constructor(client: RedisClientAdapter) {
    this.redis = new TenantRedisSessionStore(client);
  }

  put(scope: TenantScope, key: string, value: unknown, ttlSeconds?: number): Promise<void> {
    return this.redis.setSession(scope, key, value, ttlSeconds);
  }

  get<T>(scope: TenantScope, key: string): Promise<T | undefined> {
    return this.redis.getSession<T>(scope, key);
  }

  delete(scope: TenantScope, key: string): Promise<boolean> {
    return this.redis.deleteSession(scope, key);
  }
}

export class PersistentVectorMemory {
  private readonly vector: TenantVectorNamespaceStore;

  constructor(client: VectorClientAdapter, collection: string) {
    this.vector = new TenantVectorNamespaceStore(client, collection);
  }

  upsert(scope: TenantScope, id: string, embedding: number[], metadata?: Record<string, unknown>): Promise<void> {
    return this.vector.upsert(scope, id, embedding, metadata);
  }

  search(scope: TenantScope, embedding: number[], topK = 5) {
    return this.vector.search(scope, embedding, topK);
  }
}

export class PersistentGraphMemory {
  private readonly graph: TenantGraphStore;

  constructor(client: GraphClientAdapter) {
    this.graph = new TenantGraphStore(client);
  }

  upsertNode(scope: TenantScope, node: { id: string; type: string; properties: Record<string, unknown> }): Promise<void> {
    return this.graph.upsertNode(scope, node);
  }

  createRelation(scope: TenantScope, relation: { from: string; to: string; relation: string; properties?: Record<string, unknown> }): Promise<void> {
    return this.graph.createRelation(scope, relation);
  }

  listNeighbors(scope: TenantScope, nodeId: string) {
    return this.graph.listNeighbors(scope, nodeId);
  }
}
