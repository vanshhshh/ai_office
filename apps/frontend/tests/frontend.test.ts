import assert from 'node:assert/strict';

process.env.NEXT_PUBLIC_API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:3030';
process.env.NEXT_PUBLIC_WS_URL = process.env.NEXT_PUBLIC_WS_URL ?? 'ws://localhost:3030/frontend-events';

async function testRuntimeSettings(): Promise<void> {
  const { loadFrontendSettings } = await import('../lib/settings');
  const settings = loadFrontendSettings();
  assert.ok(settings.apiBaseUrl.length > 0);
  assert.ok(settings.websocketUrl.length > 0);
}

async function testIntegrationCards(): Promise<void> {
  const { buildIntegrationCards } = await import('../lib/api');
  const cards = buildIntegrationCards(
    [
      { slug: 'gmail', name: 'Gmail', categories: ['communication'], authSchemes: ['oauth2'] },
      { slug: 'slack', name: 'Slack', categories: ['communication'], authSchemes: ['oauth2'] }
    ],
    [
      {
        tenantId: 'tenant-1',
        workspaceId: 'workspace-1',
        userId: 'user-1',
        toolkitSlug: 'gmail',
        connectionId: 'conn-1',
        status: 'ACTIVE',
        scopes: [],
        connectedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
    ]
  );

  const gmailCard = cards.find((item) => item.slug === 'gmail');
  const slackCard = cards.find((item) => item.slug === 'slack');
  assert.equal(gmailCard?.connected, true);
  assert.equal(slackCard?.connected, false);
}

async function testAgentStoreMutations(): Promise<void> {
  const { useAgentStore } = await import('../store/agentStore');
  useAgentStore.setState({
    selectedAgentId: undefined,
    agents: [],
    isLoading: false,
    error: undefined,
    lastSyncedAt: undefined
  });

  useAgentStore.getState().upsertAgent({
    id: 'agent-1',
    name: 'Agent One',
    tenantId: 'tenant-1',
    workspaceId: 'workspace-1',
    group: 'executive',
    engine: 'executive-orchestrator',
    autonomyLevel: 2,
    state: 'idle',
    kpi: {
      label: 'pipeline',
      value: 1,
      target: 2,
      unit: 'count',
      trend: 'up'
    },
    budget: {
      ceiling: 1000,
      spent: 10,
      currency: 'USD'
    },
    workflows: [],
    lastUpdated: new Date().toISOString()
  });

  useAgentStore.getState().selectAgent('agent-1');
  const state = useAgentStore.getState();
  assert.equal(state.agents.length, 1);
  assert.equal(state.selectedAgentId, 'agent-1');
}

async function testIntegrationStoreScopeGuard(): Promise<void> {
  const { useIntegrationStore } = await import('../store/integrationStore');
  useIntegrationStore.setState({
    tenantId: '',
    workspaceId: '',
    toolkits: [],
    connections: [],
    overview: [],
    customApiKeys: [],
    cards: [],
    isLoading: false,
    error: undefined,
    lastSyncedAt: undefined
  });

  await assert.rejects(
    () => useIntegrationStore.getState().initiateConnect('gmail'),
    /Tenant scope is required before integration actions can run/
  );
}

async function testCycleViewerDefaults(): Promise<void> {
  const { useCycleViewerStore } = await import('../store/cycleViewerStore');
  const state = useCycleViewerStore.getState();
  assert.equal(state.tenantId, '');
  assert.equal(state.workspaceId, '');
}

async function run(): Promise<void> {
  await testRuntimeSettings();
  await testIntegrationCards();
  await testAgentStoreMutations();
  await testIntegrationStoreScopeGuard();
  await testCycleViewerDefaults();
  console.log('frontend tests passed');
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
