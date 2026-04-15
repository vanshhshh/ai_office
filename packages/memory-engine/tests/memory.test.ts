import assert from 'node:assert/strict';
import {
  InMemoryGraphDB,
  InMemoryVectorDB,
  KnowledgeStore,
  PersistentGraphMemory,
  PersistentSessionMemory,
  PersistentVectorMemory,
  SessionMemory,
  embedText,
  retrieve
} from '../src';

async function testEmbeddingsAndVectorSearch(): Promise<void> {
  const db = new InMemoryVectorDB();
  const v1 = embedText('autonomous systems');
  const v2 = embedText('governance controls');
  db.upsertVector('k1', v1, { topic: 'autonomy' });
  db.upsertVector('k2', v2, { topic: 'governance' });

  const results = db.search(embedText('autonomous operations'), 2);
  assert.equal(results.length, 2);
  assert.equal(results[0].score >= results[1].score, true);

  db.upsertVectorScoped(
    { tenantId: 'tenant-a', workspaceId: 'workspace-1' },
    'k1',
    v1,
    { topic: 'autonomy' }
  );
  db.upsertVectorScoped(
    { tenantId: 'tenant-b', workspaceId: 'workspace-1' },
    'k1',
    v2,
    { topic: 'governance' }
  );

  const scopedResults = db.searchScoped(
    { tenantId: 'tenant-a', workspaceId: 'workspace-1' },
    embedText('autonomous systems'),
    5
  );

  assert.equal(scopedResults.length, 1);
  assert.equal(scopedResults[0]?.id, 'k1');
}

async function testKnowledgeRetrieveAndSessionMemory(): Promise<void> {
  const vectorDb = new InMemoryVectorDB();
  const store = new KnowledgeStore();

  store.upsert('doc-1', 'budget guardrails and escalation rules', ['budget', 'risk']);
  store.upsert('doc-2', 'multi-agent routing and orchestration', ['routing']);
  vectorDb.upsertVector('doc-1', embedText('budget guardrails and escalation rules'));
  vectorDb.upsertVector('doc-2', embedText('multi-agent routing and orchestration'));

  const retrieved = retrieve('budget risk controls', { vectorDb, store }, 2);
  assert.equal(retrieved.length >= 1, true);

  const session = new SessionMemory();
  session.put('last_query', 'budget risk controls');
  assert.equal(session.get<string>('last_query'), 'budget risk controls');
  assert.equal(Object.keys(session.snapshot()).length, 1);

  store.upsertScoped(
    { tenantId: 'tenant-a', workspaceId: 'workspace-1' },
    'policy-1',
    'tenant policy document',
    ['policy']
  );
  store.upsertScoped(
    { tenantId: 'tenant-b', workspaceId: 'workspace-1' },
    'policy-1',
    'different tenant policy',
    ['policy']
  );

  const tenantAEntries = store.listScoped({
    tenantId: 'tenant-a',
    workspaceId: 'workspace-1'
  });
  const tenantBEntries = store.listScoped({
    tenantId: 'tenant-b',
    workspaceId: 'workspace-1'
  });
  assert.equal(tenantAEntries.length, 1);
  assert.equal(tenantBEntries.length, 1);
  assert.notEqual(tenantAEntries[0]?.content, tenantBEntries[0]?.content);

  session.putScoped(
    { tenantId: 'tenant-a', workspaceId: 'workspace-1' },
    'last_query',
    'policy lookup A'
  );
  session.putScoped(
    { tenantId: 'tenant-b', workspaceId: 'workspace-1' },
    'last_query',
    'policy lookup B'
  );

  assert.equal(
    session.getScoped<string>({ tenantId: 'tenant-a', workspaceId: 'workspace-1' }, 'last_query'),
    'policy lookup A'
  );
  assert.equal(
    session.getScoped<string>({ tenantId: 'tenant-b', workspaceId: 'workspace-1' }, 'last_query'),
    'policy lookup B'
  );

  session.clear();
  assert.equal(Object.keys(session.snapshot()).length, 0);
}

async function testGraphRelations(): Promise<void> {
  const graph = new InMemoryGraphDB();
  graph.upsertNode({
    id: 'goal-1',
    type: 'goal',
    properties: { name: 'lead growth' }
  });
  graph.upsertNode({
    id: 'decision-1',
    type: 'decision',
    properties: { owner: 'orchestrator' }
  });
  graph.createRelation('goal-1', 'decision-1', 'goal_decision');

  const neighbors = graph.neighbors('goal-1');
  assert.equal(neighbors.length, 1);
  assert.equal(neighbors[0].id, 'decision-1');

  graph.upsertNodeScoped(
    { tenantId: 'tenant-a', workspaceId: 'workspace-1' },
    {
      id: 'goal-1',
      type: 'goal',
      properties: { name: 'tenant goal' }
    }
  );
  graph.upsertNodeScoped(
    { tenantId: 'tenant-a', workspaceId: 'workspace-1' },
    {
      id: 'decision-1',
      type: 'decision',
      properties: { owner: 'tenant orchestrator' }
    }
  );
  graph.createRelationScoped(
    { tenantId: 'tenant-a', workspaceId: 'workspace-1' },
    'goal-1',
    'decision-1',
    'goal_decision'
  );

  const scopedNeighbors = graph.neighborsScoped(
    { tenantId: 'tenant-a', workspaceId: 'workspace-1' },
    'goal-1'
  );
  assert.equal(scopedNeighbors.length, 1);
  assert.equal(scopedNeighbors[0]?.id, 'decision-1');
}

async function testPersistentMemoryAdapters(): Promise<void> {
  const redisState = new Map<string, string>();
  const session = new PersistentSessionMemory({
    async set(key: string, value: string): Promise<void> {
      redisState.set(key, value);
    },
    async get(key: string): Promise<string | null> {
      return redisState.get(key) ?? null;
    },
    async del(key: string): Promise<number> {
      return redisState.delete(key) ? 1 : 0;
    }
  });

  const scope = { tenantId: 'tenant-a', workspaceId: 'workspace-1' };
  await session.put(scope, 'last_query', 'budget forecast');
  const query = await session.get<string>(scope, 'last_query');
  assert.equal(query, 'budget forecast');

  let vectorQueryFilter: unknown;
  const vector = new PersistentVectorMemory(
    {
      async upsert(): Promise<void> {},
      async query(input): Promise<Array<{ id: string; score: number; payload: Record<string, unknown> }>> {
        vectorQueryFilter = input.filter;
        return [];
      }
    },
    'tenant-memory'
  );
  await vector.upsert(scope, 'doc-1', [0.1, 0.2, 0.3], { source: 'test' });
  await vector.search(scope, [0.1, 0.2, 0.3], 3);
  assert.ok(vectorQueryFilter);

  const graphQueries: string[] = [];
  const graph = new PersistentGraphMemory({
    async run(query: string, _params: Record<string, unknown>): Promise<{ records: Array<Record<string, unknown>> }> {
      graphQueries.push(query);
      return { records: [] };
    }
  });

  await graph.upsertNode(scope, {
    id: 'goal-1',
    type: 'goal',
    properties: { score: 1 }
  });
  await graph.createRelation(scope, {
    from: 'goal-1',
    to: 'decision-1',
    relation: 'goal_decision'
  });
  assert.equal(graphQueries.length >= 2, true);
}

async function run(): Promise<void> {
  await testEmbeddingsAndVectorSearch();
  await testKnowledgeRetrieveAndSessionMemory();
  await testGraphRelations();
  await testPersistentMemoryAdapters();
  console.log('memory-engine tests passed');
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
