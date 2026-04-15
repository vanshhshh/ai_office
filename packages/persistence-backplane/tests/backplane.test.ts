import assert from 'node:assert/strict';
import {
  PostgresStateStore,
  TenantGraphStore,
  TenantRedisSessionStore,
  TenantVectorNamespaceStore,
  buildRedisSessionKey,
  buildRlsScopeStatements,
  buildVectorTenantFilter,
  type GraphClientAdapter,
  type RedisClientAdapter,
  type SqlClient,
  type VectorClientAdapter
} from '../src';

async function testRlsScopeStatements(): Promise<void> {
  const statements = buildRlsScopeStatements({
    tenantId: 'tenant-a',
    workspaceId: 'workspace-1'
  });

  assert.equal(statements.length, 2);
  assert.match(statements[0]?.text ?? '', /set_config\('app.tenant_id'/);
  assert.match(statements[1]?.text ?? '', /set_config\('app.workspace_id'/);
}

async function testPostgresStoreWritesScopedQueries(): Promise<void> {
  const queries: Array<{ text: string; values?: unknown[] }> = [];
  const client: SqlClient = {
    async query<T>(text: string, values?: unknown[]): Promise<{ rows: T[] }> {
      queries.push({ text, values });
      return { rows: [] };
    }
  };

  const store = new PostgresStateStore(client);
  await store.upsertGoal(
    { tenantId: 'tenant-a', workspaceId: 'workspace-1' },
    {
      id: 'goal-1',
      tenantId: 'tenant-a',
      workspaceId: 'workspace-1',
      agentId: 'agent-1',
      ownerEngineId: 'exec',
      title: 'Grow revenue',
      comparator: 'gte',
      targetValue: 100,
      currentValue: 60,
      escalationThresholdPct: 0.6,
      budgetCeiling: 100000,
      status: 'active'
    }
  );

  assert.equal(queries.length >= 3, true);
  assert.match(queries[2]?.text ?? '', /insert into goals/i);
}

async function testRedisSessionStoreKeys(): Promise<void> {
  const state = new Map<string, string>();
  const client: RedisClientAdapter = {
    async set(key: string, value: string): Promise<void> {
      state.set(key, value);
    },
    async get(key: string): Promise<string | null> {
      return state.get(key) ?? null;
    },
    async del(key: string): Promise<number> {
      return state.delete(key) ? 1 : 0;
    },
    async expire(): Promise<number> {
      return 1;
    }
  };

  const store = new TenantRedisSessionStore(client);
  const key = buildRedisSessionKey(
    { tenantId: 'tenant-a', workspaceId: 'workspace-1' },
    'session-1'
  );
  assert.match(key, /tenant:tenant-a:workspace-1:session-1/);

  await store.setSession(
    { tenantId: 'tenant-a', workspaceId: 'workspace-1' },
    'session-1',
    { hello: 'world' }
  );

  const session = await store.getSession<{ hello: string }>(
    { tenantId: 'tenant-a', workspaceId: 'workspace-1' },
    'session-1'
  );
  assert.equal(session?.hello, 'world');
}

async function testVectorAndGraphScopeFilters(): Promise<void> {
  const vectorCalls: Array<{ collection: string; points?: unknown; filter?: unknown }> = [];
  const vectorClient: VectorClientAdapter = {
    async upsert(collection: string, points): Promise<void> {
      vectorCalls.push({ collection, points });
    },
    async query(input): Promise<Array<{ id: string; score: number; payload: Record<string, unknown> }>> {
      vectorCalls.push({ collection: input.collection, filter: input.filter });
      return [];
    }
  };

  const vectorStore = new TenantVectorNamespaceStore(vectorClient, 'memory');
  await vectorStore.upsert(
    { tenantId: 'tenant-a', workspaceId: 'workspace-1' },
    'doc-1',
    [0.1, 0.2]
  );
  await vectorStore.search({ tenantId: 'tenant-a', workspaceId: 'workspace-1' }, [0.1, 0.2], 3);

  const filter = buildVectorTenantFilter({ tenantId: 'tenant-a', workspaceId: 'workspace-1' });
  const must = (filter.must as Array<Record<string, unknown>> | undefined) ?? [];
  assert.deepEqual(must[0], { key: 'tenant_id', match: { value: 'tenant-a' } });

  const graphQueries: Array<{ query: string; params: Record<string, unknown> }> = [];
  const graphClient: GraphClientAdapter = {
    async run(query: string, params: Record<string, unknown>): Promise<{ records: Array<Record<string, unknown>> }> {
      graphQueries.push({ query, params });
      return { records: [] };
    }
  };

  const graphStore = new TenantGraphStore(graphClient);
  await graphStore.upsertNode(
    { tenantId: 'tenant-a', workspaceId: 'workspace-1' },
    {
      id: 'goal-1',
      type: 'goal',
      properties: { score: 90 }
    }
  );

  assert.equal(graphQueries.length >= 1, true);
  assert.equal(graphQueries[0]?.params.tenantId, 'tenant-a');
}

async function testTenantIntegrationStoreQueries(): Promise<void> {
  const queries: Array<{ text: string; values?: unknown[] }> = [];
  const client: SqlClient = {
    async query<T>(text: string, values?: unknown[]): Promise<{ rows: T[] }> {
      queries.push({ text, values });
      return {
        rows: [] as T[]
      };
    }
  };

  const store = new PostgresStateStore(client);
  await store.upsertTenantIntegration(
    { tenantId: 'tenant-a', workspaceId: 'workspace-1' },
    {
      tenantId: 'tenant-a',
      workspaceId: 'workspace-1',
      toolkitSlug: 'gmail',
      connectionId: 'conn-1',
      composioUserId: 'tenant_tenant-a',
      status: 'ACTIVE',
      scopes: ['email.send'],
      connectedAt: '2026-02-23T00:00:00.000Z'
    }
  );

  await store.upsertTenantCustomApiKey(
    { tenantId: 'tenant-a', workspaceId: 'workspace-1' },
    {
      tenantId: 'tenant-a',
      workspaceId: 'workspace-1',
      integrationSlug: 'internal_erp',
      label: 'ERP',
      keyRef: 'vault://ref',
      maskedKey: 'abcd****wxyz',
      status: 'active'
    }
  );

  await store.upsertToolkitCriticalityOverride(
    { tenantId: 'tenant-a', workspaceId: 'workspace-1' },
    {
      tenantId: 'tenant-a',
      workspaceId: 'workspace-1',
      agentId: 'fullstack-dev',
      toolkitSlug: 'github',
      level: 'critical',
      updatedBy: 'admin-user'
    }
  );

  await store.listToolkitCriticalityOverrides({
    tenantId: 'tenant-a',
    workspaceId: 'workspace-1',
    agentId: 'fullstack-dev'
  });

  await store.deleteToolkitCriticalityOverride(
    { tenantId: 'tenant-a', workspaceId: 'workspace-1' },
    {
      agentId: 'fullstack-dev',
      toolkitSlug: 'github'
    }
  );

  assert.equal(queries.length >= 6, true);
  assert.match(
    queries.find((query) => /insert into tenant_integrations/i.test(query.text))?.text ?? '',
    /tenant_integrations/i
  );
  assert.match(
    queries.find((query) => /insert into tenant_custom_api_keys/i.test(query.text))?.text ?? '',
    /tenant_custom_api_keys/i
  );
  assert.match(
    queries.find((query) => /toolkit_criticality_overrides/i.test(query.text))?.text ?? '',
    /toolkit_criticality_overrides/i
  );
}

async function run(): Promise<void> {
  await testRlsScopeStatements();
  await testPostgresStoreWritesScopedQueries();
  await testRedisSessionStoreKeys();
  await testVectorAndGraphScopeFilters();
  await testTenantIntegrationStoreQueries();
  console.log('persistence-backplane tests passed');
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
