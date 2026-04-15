import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import {
  checkTenantActionRateLimit,
  composioUserIdForTenant,
  executeToolForTenant,
  exportTenantMcpServer,
  hasActiveConnectionForToolkit,
  initiateToolkitConnection,
  listAvailableToolkits,
  resetTenantActionRateLimits,
  listTenantConnections,
  loadToolsForTenant,
  setComposioClientForTests
} from '../src';
import type {
  ComposioConnectionRequestLike,
  ComposioConnectedAccountLike,
  ComposioExecuteResponseLike,
  ComposioSdkClient,
  ComposioToolkitsListLike
} from '../src';

function loadRootEnv(): void {
  const envPath = path.resolve(process.cwd(), '../../.env');
  if (!existsSync(envPath)) {
    return;
  }

  const raw = readFileSync(envPath, 'utf8');
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) {
      continue;
    }

    const index = trimmed.indexOf('=');
    if (index <= 0) {
      continue;
    }

    const key = trimmed.slice(0, index).trim();
    const value = trimmed.slice(index + 1).trim();
    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

function createTestClient(): ComposioSdkClient {
  return {
    tools: {
      async get(_userId: string): Promise<unknown> {
        return [
          {
            function: {
              name: 'GMAIL_SEND_EMAIL'
            }
          },
          {
            function: {
              name: 'LINKEDIN_CREATE_POST'
            }
          }
        ];
      },
      async execute(_slug: string): Promise<ComposioExecuteResponseLike> {
        return {
          successful: true,
          data: {
            ok: true
          },
          error: null,
          logId: 'log-1'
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
                description: 'Email automation',
                categories: [{ slug: 'communication', name: 'Communication' }],
                toolsCount: 12,
                triggersCount: 3
              }
            }
          ]
        };
      },
      async authorize(
        _userId: string,
        _toolkitSlug: string
      ): Promise<ComposioConnectionRequestLike> {
        return {
          id: 'conn-1',
          status: 'INITIATED',
          redirectUrl: 'https://oauth.example/connect'
        };
      }
    },
    connectedAccounts: {
      async list(): Promise<{ items: ComposioConnectedAccountLike[] }> {
        return {
          items: [
            {
              id: 'conn-1',
              status: 'ACTIVE',
              toolkit: {
                slug: 'gmail'
              },
              authConfig: {
                id: 'ac-1'
              },
              createdAt: '2026-01-01T00:00:00.000Z',
              updatedAt: '2026-01-01T00:00:00.000Z'
            }
          ]
        };
      },
      async get(connectionId: string): Promise<ComposioConnectedAccountLike> {
        return {
          id: connectionId,
          status: 'ACTIVE',
          toolkit: {
            slug: 'gmail'
          },
          authConfig: {
            id: 'ac-1'
          }
        };
      },
      async delete(): Promise<unknown> {
        return {
          deleted: true
        };
      },
      async link(
        _userId: string,
        _authConfigId: string
      ): Promise<ComposioConnectionRequestLike> {
        return {
          id: 'conn-2',
          status: 'INITIATED',
          redirectUrl: 'https://oauth.example/connect2'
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
        sessionId: 'session-1',
        mcp: {
          url: 'https://mcp.example/session-1',
          headers: {
            authorization: 'Bearer mcp_token'
          }
        }
      };
    }
  };
}

async function testTenantUserId(): Promise<void> {
  assert.equal(composioUserIdForTenant('tenant-a'), 'tenant_tenant-a');
}

async function testToolLoadAndExecute(): Promise<void> {
  const tools = await loadToolsForTenant({
    tenantId: 'tenant-a',
    workspaceId: 'workspace-1',
    toolkits: ['gmail', 'linkedin'],
    allowedTools: ['GMAIL_SEND_EMAIL']
  });
  assert.equal(tools.tools.length, 1);

  const execution = await executeToolForTenant({
    tenantId: 'tenant-a',
    workspaceId: 'workspace-1',
    toolSlug: 'GMAIL_SEND_EMAIL',
    arguments: {
      to: 'a@acme.com'
    }
  });
  assert.equal(typeof execution.successful, 'boolean');
  if (execution.successful) {
    assert.equal(execution.data.ok, true);
    return;
  }

  assert.equal(typeof execution.error, 'string');
  assert.ok((execution.error ?? '').length > 0);
}

async function testConnectionManagerFlows(): Promise<void> {
  const toolkits = await listAvailableToolkits(10);
  assert.equal(toolkits.length, 1);
  assert.equal(toolkits[0]?.slug, 'gmail');

  const auth = await initiateToolkitConnection({
    tenantId: 'tenant-a',
    workspaceId: 'workspace-1',
    toolkitSlug: 'gmail'
  });
  assert.equal(auth.connectionId, 'conn-1');
  assert.match(auth.redirectUrl ?? '', /oauth/);

  const connections = await listTenantConnections({
    tenantId: 'tenant-a',
    workspaceId: 'workspace-1'
  });
  assert.equal(connections.length, 1);
  assert.equal(connections[0]?.toolkitSlug, 'gmail');
  const hasActive = await hasActiveConnectionForToolkit({
    tenantId: 'tenant-a',
    workspaceId: 'workspace-1',
    toolkitSlug: 'gmail'
  });
  assert.equal(hasActive, true);

  const mcp = await exportTenantMcpServer({
    tenantId: 'tenant-a',
    workspaceId: 'workspace-1',
    toolkits: ['gmail']
  });
  assert.equal(mcp.sessionId, 'session-1');
  assert.match(mcp.url, /mcp\.example/);
}

async function testRateLimit(): Promise<void> {
  resetTenantActionRateLimits();
  const first = checkTenantActionRateLimit({
    tenantId: 'tenant-a',
    workspaceId: 'workspace-1',
    actionType: 'lead-sync',
    limitPerWindow: 1
  });
  assert.equal(first.allowed, true);

  const second = checkTenantActionRateLimit({
    tenantId: 'tenant-a',
    workspaceId: 'workspace-1',
    actionType: 'lead-sync',
    limitPerWindow: 1
  });
  assert.equal(second.allowed, false);
}

async function run(): Promise<void> {
  loadRootEnv();
  setComposioClientForTests(createTestClient());
  await testTenantUserId();
  await testToolLoadAndExecute();
  await testConnectionManagerFlows();
  await testRateLimit();
  setComposioClientForTests(undefined);
  console.log('composio-integration tests passed');
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
