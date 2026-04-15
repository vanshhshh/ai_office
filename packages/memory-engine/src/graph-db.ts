import { namespaceKey, type TenantNamespace } from './tenant-scope';

export interface GraphNode {
  id: string;
  type: string;
  properties: Record<string, unknown>;
  tenantId?: string;
  workspaceId?: string;
}

export interface GraphEdge {
  from: string;
  to: string;
  type: string;
  properties: Record<string, unknown>;
  tenantId?: string;
  workspaceId?: string;
}

function scopedNodeId(namespace: Partial<TenantNamespace>, nodeId: string): string {
  return `${namespaceKey(namespace)}:${nodeId}`;
}

function stripScopedNodeId(value: string): string {
  const parts = value.split(':');
  if (parts.length < 3) {
    return value;
  }

  return parts.slice(2).join(':');
}

export class InMemoryGraphDB {
  private readonly nodes = new Map<string, GraphNode>();
  private readonly edges: GraphEdge[] = [];

  upsertNode(node: GraphNode): GraphNode {
    this.nodes.set(node.id, node);
    return node;
  }

  createRelation(from: string, to: string, type: string, properties: Record<string, unknown> = {}): GraphEdge {
    const edge: GraphEdge = { from, to, type, properties };
    this.edges.push(edge);
    return edge;
  }

  getNode(nodeId: string): GraphNode | undefined {
    return this.nodes.get(nodeId);
  }

  neighbors(nodeId: string): GraphNode[] {
    const outgoing = this.edges.filter((edge) => edge.from === nodeId);
    return outgoing
      .map((edge) => this.nodes.get(edge.to))
      .filter((node): node is GraphNode => node !== undefined);
  }

  listEdges(type?: string): GraphEdge[] {
    if (!type) {
      return [...this.edges];
    }

    return this.edges.filter((edge) => edge.type === type);
  }

  upsertNodeScoped(
    namespace: Partial<TenantNamespace>,
    node: Omit<GraphNode, 'tenantId' | 'workspaceId'>
  ): GraphNode {
    const scoped: GraphNode = {
      ...node,
      id: scopedNodeId(namespace, node.id),
      tenantId: namespace.tenantId ?? 'public',
      workspaceId: namespace.workspaceId ?? 'default'
    };

    this.upsertNode(scoped);
    return {
      ...scoped,
      id: node.id
    };
  }

  createRelationScoped(
    namespace: Partial<TenantNamespace>,
    from: string,
    to: string,
    type: string,
    properties: Record<string, unknown> = {}
  ): GraphEdge {
    const edge = this.createRelation(
      scopedNodeId(namespace, from),
      scopedNodeId(namespace, to),
      type,
      {
        ...properties,
        tenantId: namespace.tenantId ?? 'public',
        workspaceId: namespace.workspaceId ?? 'default'
      }
    );

    return {
      ...edge,
      from,
      to,
      tenantId: namespace.tenantId ?? 'public',
      workspaceId: namespace.workspaceId ?? 'default'
    };
  }

  getNodeScoped(namespace: Partial<TenantNamespace>, nodeId: string): GraphNode | undefined {
    const node = this.getNode(scopedNodeId(namespace, nodeId));
    if (!node) {
      return undefined;
    }

    return {
      ...node,
      id: nodeId
    };
  }

  neighborsScoped(namespace: Partial<TenantNamespace>, nodeId: string): GraphNode[] {
    return this.neighbors(scopedNodeId(namespace, nodeId)).map((node) => ({
      ...node,
      id: stripScopedNodeId(node.id)
    }));
  }

  listEdgesScoped(namespace: Partial<TenantNamespace>, type?: string): GraphEdge[] {
    const prefix = `${namespaceKey(namespace)}:`;
    return this.listEdges(type)
      .filter((edge) => edge.from.startsWith(prefix) || edge.to.startsWith(prefix))
      .map((edge) => ({
        ...edge,
        from: stripScopedNodeId(edge.from),
        to: stripScopedNodeId(edge.to)
      }));
  }
}
