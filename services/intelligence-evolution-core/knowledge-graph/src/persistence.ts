import type { SqlClient } from '../../../../packages/persistence-backplane/src';
import type {
  DecisionRecord,
  KnowledgePersistenceAdapter,
  OutcomeRecord,
  RelationRecord
} from './service';

export class KnowledgeGraphPersistenceAdapter implements KnowledgePersistenceAdapter {
  private schemaReady: Promise<void> | undefined;

  constructor(private readonly client: SqlClient) {}

  private ensureSchema(): Promise<void> {
    if (this.schemaReady) {
      return this.schemaReady;
    }

    this.schemaReady = (async () => {
      await this.client.query(
        `create table if not exists knowledge_graph_nodes (
          tenant_id text not null,
          workspace_id text not null,
          node_id text not null,
          node_type text not null,
          properties jsonb not null default '{}'::jsonb,
          created_at timestamptz not null default now(),
          updated_at timestamptz not null default now(),
          primary key (tenant_id, workspace_id, node_id)
        )`
      );
      await this.client.query(
        `create table if not exists knowledge_graph_relations (
          tenant_id text not null,
          workspace_id text not null,
          from_node_id text not null,
          to_node_id text not null,
          relation text not null,
          properties jsonb not null default '{}'::jsonb,
          created_at timestamptz not null default now(),
          updated_at timestamptz not null default now(),
          primary key (tenant_id, workspace_id, from_node_id, to_node_id, relation)
        )`
      );
    })();

    return this.schemaReady;
  }

  async recordDecision(decision: DecisionRecord): Promise<void> {
    await this.ensureSchema();
    await this.client.query(
      `insert into knowledge_graph_nodes (
        tenant_id, workspace_id, node_id, node_type, properties, updated_at
      ) values ($1, $2, $3, $4, $5::jsonb, now())
      on conflict (tenant_id, workspace_id, node_id)
      do update set
        node_type = excluded.node_type,
        properties = excluded.properties,
        updated_at = now()`,
      [
        decision.tenantId,
        decision.workspaceId,
        decision.id,
        'decision',
        JSON.stringify({
          objectiveId: decision.objectiveId,
          engineId: decision.engineId,
          summary: decision.summary,
          estimatedCost: decision.estimatedCost,
          agentId: decision.agentId,
          timestamp: decision.timestamp
        })
      ]
    );
  }

  async recordOutcome(outcome: OutcomeRecord): Promise<void> {
    await this.ensureSchema();

    const outcomeNodeId = `${outcome.decisionId}:outcome:${outcome.timestamp}`;
    await this.client.query(
      `insert into knowledge_graph_nodes (
        tenant_id, workspace_id, node_id, node_type, properties, updated_at
      ) values ($1, $2, $3, $4, $5::jsonb, now())
      on conflict (tenant_id, workspace_id, node_id)
      do update set
        node_type = excluded.node_type,
        properties = excluded.properties,
        updated_at = now()`,
      [
        outcome.tenantId,
        outcome.workspaceId,
        outcomeNodeId,
        'outcome',
        JSON.stringify({
          decisionId: outcome.decisionId,
          objectiveId: outcome.objectiveId,
          success: outcome.success,
          kpiDelta: outcome.kpiDelta,
          note: outcome.note,
          agentId: outcome.agentId,
          timestamp: outcome.timestamp
        })
      ]
    );

    await this.client.query(
      `insert into knowledge_graph_relations (
        tenant_id, workspace_id, from_node_id, to_node_id, relation, properties, updated_at
      ) values ($1, $2, $3, $4, $5, $6::jsonb, now())
      on conflict (tenant_id, workspace_id, from_node_id, to_node_id, relation)
      do update set
        properties = excluded.properties,
        updated_at = now()`,
      [
        outcome.tenantId,
        outcome.workspaceId,
        outcome.decisionId,
        outcomeNodeId,
        'decision_outcome',
        JSON.stringify({
          agentId: outcome.agentId,
          timestamp: outcome.timestamp
        })
      ]
    );
  }

  async recordRelation(relation: RelationRecord): Promise<void> {
    await this.ensureSchema();
    await this.client.query(
      `insert into knowledge_graph_relations (
        tenant_id, workspace_id, from_node_id, to_node_id, relation, properties, updated_at
      ) values ($1, $2, $3, $4, $5, $6::jsonb, now())
      on conflict (tenant_id, workspace_id, from_node_id, to_node_id, relation)
      do update set
        properties = excluded.properties,
        updated_at = now()`,
      [
        relation.tenantId,
        relation.workspaceId,
        relation.from,
        relation.to,
        relation.relation,
        JSON.stringify({
          agentId: relation.agentId,
          timestamp: relation.timestamp
        })
      ]
    );
  }
}

export function createKnowledgeGraphPostgresPersistenceAdapter(
  client: SqlClient
): KnowledgeGraphPersistenceAdapter {
  return new KnowledgeGraphPersistenceAdapter(client);
}
