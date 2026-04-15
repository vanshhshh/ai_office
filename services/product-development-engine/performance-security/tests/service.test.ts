import assert from 'node:assert/strict';
import {
  assessPerformance,
  assessSecurity,
  gateRelease,
  runPerformanceGuardReal
} from '../src/service';
import { setComposioClientForTests } from '../../../../packages/composio-integration/src';
import type {
  ComposioConnectionRequestLike,
  ComposioConnectedAccountLike,
  ComposioExecuteResponseLike,
  ComposioSdkClient,
  ComposioToolkitsListLike
} from '../../../../packages/composio-integration/src';

async function testPerformanceAssessment(): Promise<void> {
  const good = assessPerformance({
    lcpMs: 2100,
    cls: 0.06,
    inpMs: 170,
    ttfbMs: 520
  });

  assert.equal(good.status, 'good');
  assert.ok(good.score >= 85);

  const poor = assessPerformance({
    lcpMs: 3200,
    cls: 0.2,
    inpMs: 290,
    ttfbMs: 950
  });

  assert.equal(poor.status, 'poor');
  assert.ok(poor.recommendations.length >= 3);
}

async function testSecurityAndGateDecision(): Promise<void> {
  const security = assessSecurity([
    {
      id: 'v-1',
      severity: 'critical',
      category: 'auth',
      description: 'Privilege escalation'
    },
    {
      id: 'v-2',
      severity: 'high',
      category: 'dependency',
      description: 'Known CVE in runtime package'
    }
  ]);

  assert.equal(security.status, 'fail');
  assert.ok(security.riskScore > 0);

  const decision = gateRelease(
    {
      score: 88,
      status: 'good',
      recommendations: []
    },
    security
  );

  assert.equal(decision.allowed, false);
  assert.match(decision.reason, /security risk/i);
}

function createTestClient(): ComposioSdkClient {
  return {
    tools: {
      async get(): Promise<unknown> {
        return [{ function: { name: 'VERCEL_GET_ANALYTICS' } }];
      },
      async execute(): Promise<ComposioExecuteResponseLike> {
        return {
          successful: true,
          data: {
            id: 'analytics-1'
          },
          error: null
        };
      }
    },
    toolkits: {
      async get(): Promise<ComposioToolkitsListLike> {
        return {
          items: []
        };
      },
      async authorize(): Promise<ComposioConnectionRequestLike> {
        return {
          id: 'conn-auth',
          status: 'INITIATED'
        };
      }
    },
    connectedAccounts: {
      async list(): Promise<{ items: ComposioConnectedAccountLike[] }> {
        return { items: [] };
      },
      async get(connectionId: string): Promise<ComposioConnectedAccountLike> {
        return { id: connectionId, status: 'ACTIVE', toolkit: { slug: 'vercel' } };
      },
      async delete(): Promise<unknown> {
        return {};
      },
      async link(): Promise<ComposioConnectionRequestLike> {
        return { id: 'conn-link', status: 'INITIATED' };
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
        sessionId: 'session',
        mcp: {
          url: 'https://mcp.example/session',
          headers: {}
        }
      };
    }
  };
}

async function testPerformanceGuardRealExecution(): Promise<void> {
  setComposioClientForTests(createTestClient());
  const result = await runPerformanceGuardReal({
    tenantId: 'tenant-a',
    workspaceId: 'workspace-quality',
    vitals: {
      lcpMs: 2200,
      cls: 0.08,
      inpMs: 190,
      ttfbMs: 650
    },
    findings: [],
    siteId: 'site-1',
    connectedAccountByToolkit: {
      vercel: 'conn-vercel'
    }
  });
  assert.equal(result.attempted, 1);
  assert.ok(result.realActions >= 1);
  setComposioClientForTests(undefined);
}

async function run(): Promise<void> {
  await testPerformanceAssessment();
  await testSecurityAndGateDecision();
  await testPerformanceGuardRealExecution();
  console.log('performance-security tests passed');
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
