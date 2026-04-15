import assert from 'node:assert/strict';
import { setComposioClientForTests } from '../../../packages/composio-integration/src';
import type {
  ComposioConnectionRequestLike,
  ComposioConnectedAccountLike,
  ComposioExecuteResponseLike,
  ComposioSdkClient,
  ComposioToolkitsListLike
} from '../../../packages/composio-integration/src';
import { integrationsCoreController } from '../src/controller';

function createTestClient(): ComposioSdkClient {
  return {
    tools: {
      async get(): Promise<unknown> {
        return [];
      },
      async execute(): Promise<ComposioExecuteResponseLike> {
        return {
          successful: true,
          data: {},
          error: null
        };
      }
    },
    toolkits: {
      async get(): Promise<ComposioToolkitsListLike> {
        return {
          items: [
            {
              slug: 'gmail',
              name: 'Gmail',
              authSchemes: ['oauth2'],
              meta: {
                description: 'Email',
                toolsCount: 10,
                triggersCount: 2
              }
            }
          ]
        };
      },
      async authorize(): Promise<ComposioConnectionRequestLike> {
        return {
          id: 'conn-123',
          status: 'INITIATED',
          redirectUrl: 'https://oauth.example/redirect'
        };
      }
    },
    connectedAccounts: {
      async list(): Promise<{ items: ComposioConnectedAccountLike[] }> {
        return {
          items: [
            {
              id: 'conn-123',
              status: 'ACTIVE',
              toolkit: {
                slug: 'gmail'
              },
              authConfig: {
                id: 'ac-123'
              },
              createdAt: '2026-01-01T00:00:00.000Z',
              updatedAt: '2026-01-01T00:00:00.000Z'
            }
          ]
        };
      },
      async get(id: string): Promise<ComposioConnectedAccountLike> {
        return {
          id,
          status: 'ACTIVE',
          toolkit: {
            slug: 'gmail'
          },
          authConfig: {
            id: 'ac-123'
          }
        };
      },
      async delete(): Promise<unknown> {
        return {};
      },
      async link(): Promise<ComposioConnectionRequestLike> {
        return {
          id: 'conn-456',
          status: 'INITIATED',
          redirectUrl: 'https://oauth.example/redirect2'
        };
      }
    },
    async create(): Promise<{
      sessionId: string;
      mcp: {
        url: string;
        headers: Record<string, string>;
      };
    }> {
      return {
        sessionId: 'session-abc',
        mcp: {
          url: 'https://mcp.example/session-abc',
          headers: {
            authorization: 'Bearer token'
          }
        }
      };
    }
  };
}

function tenantHeaders(tenantId = 'tenant-a', workspaceId = 'workspace-1') {
  return {
    'x-tenant-id': tenantId,
    'x-workspace-id': workspaceId
  };
}

async function testAvailableToolkits(): Promise<void> {
  const toolkits = await integrationsCoreController.listAvailableToolkits();
  assert.ok(toolkits.length >= 1);
  assert.ok(toolkits.some((toolkit) => toolkit.slug === 'gmail'));
}

async function testConnectionLifecycle(): Promise<void> {
  const initiated = await integrationsCoreController.initiateConnect({
    headers: tenantHeaders(),
    toolkitSlug: 'gmail'
  });
  assert.equal(initiated.connectionId, 'conn-123');
  assert.match(initiated.redirectUrl ?? '', /oauth/);

  const callback = await integrationsCoreController.callback({
    headers: tenantHeaders(),
    connectionId: initiated.connectionId,
    toolkitSlug: 'gmail',
    status: 'success'
  });
  assert.equal(callback.status, 'ACTIVE');

  const connections = await integrationsCoreController.myConnections({
    headers: tenantHeaders()
  });
  assert.ok(connections.length >= 1);
  assert.equal(connections[0]?.tenantId, 'tenant-a');

  const disconnected = await integrationsCoreController.disconnect({
    headers: tenantHeaders(),
    connectionId: initiated.connectionId
  });
  assert.equal(disconnected, true);
}

async function testOverviewAndReconnect(): Promise<void> {
  const initiated = await integrationsCoreController.initiateConnect({
    headers: tenantHeaders(),
    toolkitSlug: 'gmail'
  });
  await integrationsCoreController.callback({
    headers: tenantHeaders(),
    connectionId: initiated.connectionId,
    toolkitSlug: 'gmail',
    status: 'success'
  });

  const overview = await integrationsCoreController.overview({
    headers: tenantHeaders()
  });
  assert.ok(overview.length >= 1);
  const gmail = overview.find((item) => item.toolkitSlug === 'gmail');
  assert.ok(gmail);
  assert.equal(gmail?.health, 'healthy');

  const reconnected = await integrationsCoreController.reconnect({
    headers: tenantHeaders(),
    toolkitSlug: 'gmail'
  });
  assert.equal(reconnected.toolkitSlug, 'gmail');
  assert.equal(reconnected.status, 'INITIATED');
}

async function testCustomApiKeyFlowAndMcpExport(): Promise<void> {
  const custom = await integrationsCoreController.upsertCustomApiKey({
    headers: tenantHeaders(),
    integrationSlug: 'internal_erp',
    label: 'Internal ERP',
    apiKey: 'super-secret-key-value'
  });
  assert.equal(custom.status, 'active');
  assert.ok(!custom.maskedKey.includes('super-secret-key-value'));
  assert.match(custom.keyRef, /vault:\/\//);

  const listed = await integrationsCoreController.listCustomApiKeys({
    headers: tenantHeaders()
  });
  assert.equal(listed.length, 1);

  const revoked = await integrationsCoreController.revokeCustomApiKey({
    headers: tenantHeaders(),
    integrationSlug: 'internal_erp'
  });
  assert.equal(revoked, true);

  const mcp = await integrationsCoreController.exportMcp({
    headers: tenantHeaders(),
    toolkits: ['gmail', 'slack']
  });
  assert.equal(mcp.sessionId, 'session-abc');
  assert.match(mcp.url, /mcp\.example/);
}

async function testJobQueueMonitoringSnapshot(): Promise<void> {
  const snapshot = await integrationsCoreController.jobQueueMonitoring({
    headers: tenantHeaders()
  });
  assert.equal(snapshot.tenantId, 'tenant-a');
  assert.equal(snapshot.workspaceId, 'workspace-1');
  assert.match(snapshot.queueName, /external-actions/);
  assert.match(snapshot.dlqName, /external-actions-dlq/);
}

async function testObservabilitySloSnapshot(): Promise<void> {
  const snapshot = await integrationsCoreController.observabilitySlo({
    headers: tenantHeaders()
  });
  assert.equal(snapshot.tenantId, 'tenant-a');
  assert.equal(snapshot.workspaceId, 'workspace-1');
  assert.equal(typeof snapshot.actionSuccessRate, 'number');
  assert.equal(typeof snapshot.fallbackRate, 'number');
  assert.equal(typeof snapshot.meanCycleTimeSeconds, 'number');
}

async function testFallbackComplianceSloSnapshot(): Promise<void> {
  const snapshot = await integrationsCoreController.fallbackComplianceSlo({
    headers: tenantHeaders()
  });
  assert.equal(snapshot.tenantId, 'tenant-a');
  assert.equal(snapshot.workspaceId, 'workspace-1');
  assert.equal(typeof snapshot.fallbackRate, 'number');
  assert.equal(typeof snapshot.recoveryTimeMinutes, 'number');
  assert.equal(typeof snapshot.criticalConnectionUptimePct, 'number');
}

async function run(): Promise<void> {
  setComposioClientForTests(createTestClient());
  await testAvailableToolkits();
  await testConnectionLifecycle();
  await testOverviewAndReconnect();
  await testCustomApiKeyFlowAndMcpExport();
  await testJobQueueMonitoringSnapshot();
  await testObservabilitySloSnapshot();
  await testFallbackComplianceSloSnapshot();
  setComposioClientForTests(undefined);
  console.log('integrations-core tests passed');
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
