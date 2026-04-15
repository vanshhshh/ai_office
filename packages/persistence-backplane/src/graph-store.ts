import type { TenantScope } from './types';

export interface GraphRecord {
  [key: string]: unknown;
}

export interface GraphClientAdapter {
  run(query: string, params: Record<string, unknown>): Promise<{ records: GraphRecord[] }>;
}

export class TenantGraphStore {
  constructor(private readonly client: GraphClientAdapter) {}

  async upsertNode(scope: TenantScope, input: {
    id: string;
    type: string;
    properties: Record<string, unknown>;
  }): Promise<void> {
    await this.client.run(
      `merge (n:Entity {tenant_id: $tenantId, workspace_id: $workspaceId, id: $id})
       set n.type = $type, n.properties = $properties`,
      {
        tenantId: scope.tenantId,
        workspaceId: scope.workspaceId,
        id: input.id,
        type: input.type,
        properties: input.properties
      }
    );
  }

  async createRelation(scope: TenantScope, input: {
    from: string;
    to: string;
    relation: string;
    properties?: Record<string, unknown>;
  }): Promise<void> {
    await this.client.run(
      `match (a:Entity {tenant_id: $tenantId, workspace_id: $workspaceId, id: $from})
       match (b:Entity {tenant_id: $tenantId, workspace_id: $workspaceId, id: $to})
       merge (a)-[r:RELATES {relation: $relation}]->(b)
       set r.properties = $properties`,
      {
        tenantId: scope.tenantId,
        workspaceId: scope.workspaceId,
        from: input.from,
        to: input.to,
        relation: input.relation,
        properties: input.properties ?? {}
      }
    );
  }

  async listNeighbors(scope: TenantScope, nodeId: string): Promise<GraphRecord[]> {
    const result = await this.client.run(
      `match (a:Entity {tenant_id: $tenantId, workspace_id: $workspaceId, id: $nodeId})-[:RELATES]->(b:Entity)
       return b.id as id, b.type as type, b.properties as properties`,
      {
        tenantId: scope.tenantId,
        workspaceId: scope.workspaceId,
        nodeId
      }
    );

    return result.records;
  }
}
