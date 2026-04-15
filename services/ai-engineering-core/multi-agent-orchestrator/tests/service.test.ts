import assert from 'node:assert/strict';
import {
  orchestrateObjective,
  orchestrateObjectiveWithTools,
  setExternalToolProvider
} from '../src/service';

async function testBestCandidateSelection(): Promise<void> {
  const result = orchestrateObjective({
    objectiveId: 'obj-routing-1',
    objective: 'Run lead enrichment cycle',
    requiredCapability: 'lead_enrichment',
    maxBudget: 20_000,
    candidates: [
      {
        id: 'agent-a',
        capabilities: ['lead_enrichment'],
        autonomyLevel: 2,
        confidence: 0.8,
        currentLoad: 0.5,
        estimatedCost: 12_000,
        enabled: true
      },
      {
        id: 'agent-b',
        capabilities: ['lead_enrichment'],
        autonomyLevel: 3,
        confidence: 0.86,
        currentLoad: 0.3,
        estimatedCost: 11_000,
        enabled: true
      }
    ]
  });

  assert.equal(result.status, 'assigned');
  assert.equal(result.selectedAgentId, 'agent-b');
}

async function testBlockedWhenNoEligibleCandidate(): Promise<void> {
  const result = orchestrateObjective({
    objectiveId: 'obj-routing-2',
    objective: 'Run campaign',
    requiredCapability: 'campaign_launch',
    maxBudget: 5_000,
    candidates: [
      {
        id: 'agent-c',
        capabilities: ['campaign_launch'],
        autonomyLevel: 4,
        confidence: 0.9,
        currentLoad: 0.2,
        estimatedCost: 10_000,
        enabled: true
      }
    ]
  });

  assert.equal(result.status, 'blocked');
  assert.equal(result.estimatedCost, 0);
}

async function testExternalToolInjection(): Promise<void> {
  setExternalToolProvider({
    inferToolkits() {
      return ['gmail'];
    },
    async getTools() {
      return {
        tenantId: 'tenant-a',
        workspaceId: 'workspace-1',
        toolkits: ['gmail'],
        tools: [{ name: 'GMAIL_SEND_EMAIL' }],
        loadedAt: new Date().toISOString()
      };
    },
    async execute() {
      return {
        provider: 'composio',
        toolSlug: 'GMAIL_SEND_EMAIL',
        successful: true,
        data: {}
      };
    }
  });

  const result = await orchestrateObjectiveWithTools({
    objectiveId: 'obj-routing-3',
    objective: 'Run outbound sequence',
    requiredCapability: 'lead_enrichment',
    maxBudget: 20_000,
    candidates: [
      {
        id: 'agent-a',
        capabilities: ['lead_enrichment'],
        autonomyLevel: 3,
        confidence: 0.84,
        currentLoad: 0.4,
        estimatedCost: 9_000,
        enabled: true
      }
    ],
    externalActions: {
      tenantId: 'tenant-a',
      workspaceId: 'workspace-1',
      toolkits: ['gmail']
    }
  });

  assert.equal(result.status, 'assigned');
  assert.equal(result.externalToolContext?.toolCount, 1);
  setExternalToolProvider(undefined);
}

async function run(): Promise<void> {
  await testBestCandidateSelection();
  await testBlockedWhenNoEligibleCandidate();
  await testExternalToolInjection();
  console.log('multi-agent-orchestrator tests passed');
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
