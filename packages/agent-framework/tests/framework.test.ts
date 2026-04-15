import assert from 'node:assert/strict';
import {
  AgentRegistry,
  EventStore,
  InMemoryMessageBus,
  boundaryForLevel,
  evaluateToolkitEligibility,
  executeExternalActionStep,
  evaluateExecutionGuards,
  getActivePromptVariant,
  listToolkitCriticalityOverrides,
  resolveConflict,
  toolkitsAtOrAboveCriticality,
  upsertPromptVariantUpgrade,
  upsertToolkitCriticalityOverride,
  routeAgentTask
} from '../src';

async function testAgentRegistryAndRouting(): Promise<void> {
  const registry = new AgentRegistry();
  registry.register({
    id: 'agent-a',
    domain: 'revenue',
    autonomyLevel: 2,
    capabilities: ['lead_scoring'],
    maxCostPerRun: 12_000,
    enabled: true,
    tenantId: 'tenant-a',
    workspaceId: 'workspace-1'
  });
  registry.register({
    id: 'agent-b',
    domain: 'revenue',
    autonomyLevel: 3,
    capabilities: ['lead_scoring'],
    maxCostPerRun: 10_000,
    enabled: true,
    tenantId: 'tenant-a',
    workspaceId: 'workspace-1'
  });
  registry.register({
    id: 'agent-c',
    domain: 'revenue',
    autonomyLevel: 4,
    capabilities: ['lead_scoring'],
    maxCostPerRun: 5_000,
    enabled: true,
    tenantId: 'tenant-b',
    workspaceId: 'workspace-1'
  });

  const routed = routeAgentTask(
    {
      objective: 'score leads',
      requiredCapability: 'lead_scoring',
      maxCostPerRun: 12_000,
      tenantId: 'tenant-a',
      workspaceId: 'workspace-1'
    },
    registry.list()
  );

  assert.ok(routed);
  assert.equal(routed?.id, 'agent-b');

  const updated = registry.setEnabled('agent-b', false, {
    tenantId: 'tenant-a',
    workspaceId: 'workspace-1'
  });
  assert.equal(updated?.enabled, false);
  assert.equal(registry.listByTenant('tenant-a').length, 2);
}

async function testExecutionGuardsAndBoundary(): Promise<void> {
  const boundary = boundaryForLevel(3);
  assert.equal(boundary.canExecute, true);
  assert.equal(boundary.canModifyGoals, false);

  const decision = evaluateExecutionGuards({
    agent: {
      id: 'agent-c',
      domain: 'ops',
      autonomyLevel: 2,
      capabilities: ['workflow'],
      maxCostPerRun: 5_000,
      enabled: true,
      tenantId: 'tenant-a',
      workspaceId: 'workspace-1'
    },
    estimatedCost: 6_000,
    requiresGoalMutation: false,
    requiresBudgetReallocation: false,
    oversightLocked: false,
    tokenState: {
      monthlyTokenAllowance: 10_000,
      tokensConsumedThisMonth: 9_500,
      projectedTokensForRun: 600
    },
    concurrencyState: {
      maxConcurrentRuns: 3,
      activeConcurrentRuns: 1
    }
  });

  assert.equal(decision.allowed, false);
}

async function testToolkitEligibilityAndExternalExecution(): Promise<void> {
  const gate = evaluateToolkitEligibility({
    engineId: 'paid-ads',
    connectedToolkits: ['googleads']
  });
  assert.equal(gate.allowed, false);
  assert.equal(gate.missingToolkits.includes('meta_ads'), true);

  const execution = await executeExternalActionStep({
    step: 'publish campaign',
    guardInput: {
      agent: {
        id: 'paid-ads',
        domain: 'marketing',
        autonomyLevel: 3,
        capabilities: ['ads'],
        maxCostPerRun: 20_000,
        enabled: true,
        tenantId: 'tenant-a',
        workspaceId: 'workspace-1'
      },
      estimatedCost: 2_000,
      requiresGoalMutation: false,
      requiresBudgetReallocation: false,
      oversightLocked: false,
      externalActionsRequired: true,
      connectedToolkits: ['googleads', 'meta_ads']
    },
    provider: {
      inferToolkits() {
        return ['googleads', 'meta_ads'];
      },
      async getTools() {
        return {
          tenantId: 'tenant-a',
          workspaceId: 'workspace-1',
          toolkits: ['googleads', 'meta_ads'],
          tools: [{ name: 'GOOGLEADS_CREATE_CAMPAIGN' }],
          loadedAt: new Date().toISOString()
        };
      },
      async execute() {
        return {
          provider: 'composio' as const,
          toolSlug: 'GOOGLEADS_CREATE_CAMPAIGN',
          successful: true,
          data: {
            campaignId: 'cmp-1'
          }
        };
      }
    },
    tenantId: 'tenant-a',
    workspaceId: 'workspace-1',
    toolSlug: 'GOOGLEADS_CREATE_CAMPAIGN',
    arguments: {
      name: 'Q2 Campaign'
    }
  });

  assert.equal(execution.status, 'executed');
  assert.equal(execution.toolSlug, 'GOOGLEADS_CREATE_CAMPAIGN');
}

async function testConflictAndMessaging(): Promise<void> {
  const winner = resolveConflict([
    {
      agentId: 'a',
      priority: 7,
      confidence: 0.8,
      estimatedValue: 80,
      estimatedCost: 20
    },
    {
      agentId: 'b',
      priority: 8,
      confidence: 0.7,
      estimatedValue: 75,
      estimatedCost: 10
    }
  ]);
  assert.equal(winner?.agentId, 'b');

  const bus = new InMemoryMessageBus();
  let received = 0;
  const unsubscribe = bus.subscribe(
    'test.topic',
    () => {
      received += 1;
    },
    {
      tenantId: 'tenant-a',
      workspaceId: 'workspace-1'
    }
  );
  await bus.publish({
    topic: 'test.topic',
    from: 'orchestrator',
    payload: { ok: true },
    scope: {
      tenantId: 'tenant-a',
      workspaceId: 'workspace-1'
    }
  });
  await bus.publish({
    topic: 'test.topic',
    from: 'orchestrator',
    payload: { ok: true },
    scope: {
      tenantId: 'tenant-b',
      workspaceId: 'workspace-1'
    }
  });
  unsubscribe();
  await bus.publish({
    topic: 'test.topic',
    from: 'orchestrator',
    payload: { ok: false },
    scope: {
      tenantId: 'tenant-a',
      workspaceId: 'workspace-1'
    }
  });

  assert.equal(received, 1);
  assert.equal(
    bus.getHistory('test.topic', {
      tenantId: 'tenant-a',
      workspaceId: 'workspace-1'
    }).length,
    2
  );
  assert.equal(bus.getHistoryByTenant('tenant-b').length, 1);
}

async function testTenantDefaultScope(): Promise<void> {
  const registry = new AgentRegistry();
  registry.register({
    id: 'default-agent',
    domain: 'ops',
    autonomyLevel: 2,
    capabilities: ['reporting'],
    maxCostPerRun: 1_000,
    enabled: true
  });

  const agent = registry.get('default-agent');
  assert.equal(agent?.tenantId, 'public');
  assert.equal(agent?.workspaceId, 'default');
}

async function testConflictAndMessagingLegacyCompatibility(): Promise<void> {
  const winner = resolveConflict([
    {
      agentId: 'a',
      priority: 7,
      confidence: 0.8,
      estimatedValue: 80,
      estimatedCost: 20
    },
    {
      agentId: 'b',
      priority: 8,
      confidence: 0.7,
      estimatedValue: 75,
      estimatedCost: 10
    }
  ]);
  assert.equal(winner?.agentId, 'b');

  const bus = new InMemoryMessageBus();
  let received = 0;
  const unsubscribe = bus.subscribe('legacy.topic', () => {
    received += 1;
  });
  await bus.publish({
    topic: 'legacy.topic',
    from: 'orchestrator',
    payload: { ok: true }
  });
  unsubscribe();
  await bus.publish({
    topic: 'legacy.topic',
    from: 'orchestrator',
    payload: { ok: false }
  });

  assert.equal(received, 1);
  assert.equal(bus.getHistory('legacy.topic').length, 2);
}

async function testTenantCriticalityOverridesAndPromptRegistry(): Promise<void> {
  await upsertToolkitCriticalityOverride({
    tenantId: 'tenant-a',
    workspaceId: 'workspace-1',
    agentId: 'fullstack-dev',
    toolkitSlug: 'supabase',
    level: 'critical',
    updatedBy: 'test-suite'
  });

  const overrides = listToolkitCriticalityOverrides({
    tenantId: 'tenant-a',
    workspaceId: 'workspace-1',
    agentId: 'fullstack-dev'
  });
  assert.ok(overrides.some((item) => item.toolkitSlug === 'supabase'));

  const critical = toolkitsAtOrAboveCriticality({
    agentId: 'fullstack-dev',
    toolkits: ['github', 'supabase'],
    minimumLevel: 'critical',
    tenantId: 'tenant-a',
    workspaceId: 'workspace-1'
  });
  assert.ok(critical.includes('supabase'));

  await upsertPromptVariantUpgrade({
    tenantId: 'tenant-a',
    workspaceId: 'workspace-1',
    agentId: 'prompt-intelligence',
    promptKey: 'weekly_report',
    variantId: 'case-A',
    variantLabel: 'Structured',
    prompt: 'Use objective-first structured output.',
    winner: 'A',
    successRate: 0.91,
    hallucinationRate: 0.04,
    latencyMs: 620,
    rationale: 'Better factual grounding under latency budget.'
  });

  const activeVariant = getActivePromptVariant({
    tenantId: 'tenant-a',
    workspaceId: 'workspace-1',
    agentId: 'prompt-intelligence',
    promptKey: 'weekly_report'
  });
  assert.equal(activeVariant?.variantId, 'case-A');
}

async function run(): Promise<void> {
  await testAgentRegistryAndRouting();
  await testExecutionGuardsAndBoundary();
  await testToolkitEligibilityAndExternalExecution();
  await testConflictAndMessaging();
  await testTenantDefaultScope();
  await testConflictAndMessagingLegacyCompatibility();
  await testTenantCriticalityOverridesAndPromptRegistry();
  await testEventStore();
  console.log('agent-framework tests passed');
}

async function testEventStore(): Promise<void> {
  const store = new EventStore();
  store.append({
    type: 'task_received',
    agentId: 'agent-x',
    objectiveId: 'obj-1',
    data: { start: true }
  });
  store.append({
    type: 'task_executed',
    agentId: 'agent-x',
    objectiveId: 'obj-1',
    data: { done: true }
  });

  assert.equal(store.list().length, 2);
  assert.equal(store.listByAgent('agent-x').length, 2);
  assert.equal(store.listByObjective('obj-1').length, 2);
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
