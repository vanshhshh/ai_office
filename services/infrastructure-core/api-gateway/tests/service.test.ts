import assert from 'node:assert/strict';
import { signJwtHs256 } from '../../../../packages/gateway-middleware/src';
import {
  clearRoutePolicies,
  evaluateGatewayRequest,
  registerRoutePolicy
} from '../src/service';

const SECRET = 'gateway-service-secret';

function token(input?: Partial<{ tenantId: string; workspaceId: string; roles: string[] }>): string {
  const now = Math.floor(Date.now() / 1000);
  return signJwtHs256(
    {
      sub: 'user-gateway',
      tenantId: input?.tenantId ?? 'tenant-a',
      workspaceId: input?.workspaceId ?? 'workspace-1',
      roles: input?.roles ?? ['workspace_viewer'],
      iat: now,
      exp: now + 3600
    },
    SECRET
  );
}

async function testGatewayPolicyAuthorization(): Promise<void> {
  process.env.GATEWAY_AUTH_SECRET = SECRET;
  clearRoutePolicies();
  registerRoutePolicy({
    path: '/v1/agents',
    methods: ['GET'],
    requiredRoles: ['workspace_viewer']
  });

  const decision = evaluateGatewayRequest({
    path: '/v1/agents',
    method: 'GET',
    headers: {
      authorization: `Bearer ${token()}`
    },
    tenantId: 'tenant-a',
    workspaceId: 'workspace-1'
  });

  assert.equal(decision.allowed, true);
  assert.equal(decision.status, 200);
  assert.equal(decision.forwardedHeaders?.['x-tenant-id'], 'tenant-a');
}

async function testGatewayRejectsMissingRole(): Promise<void> {
  process.env.GATEWAY_AUTH_SECRET = SECRET;
  clearRoutePolicies();
  registerRoutePolicy({
    path: '/v1/billing/summary',
    methods: ['GET'],
    requiredRoles: ['billing_admin']
  });

  const decision = evaluateGatewayRequest({
    path: '/v1/billing/summary',
    method: 'GET',
    headers: {
      authorization: `Bearer ${token({ roles: ['workspace_viewer'] })}`
    },
    tenantId: 'tenant-a',
    workspaceId: 'workspace-1'
  });

  assert.equal(decision.allowed, false);
  assert.equal(decision.status, 403);
}

async function testGatewayRejectsScopeMismatch(): Promise<void> {
  process.env.GATEWAY_AUTH_SECRET = SECRET;
  clearRoutePolicies();
  registerRoutePolicy({
    path: '/v1/agents',
    methods: ['GET'],
    requiredRoles: ['workspace_viewer']
  });

  const decision = evaluateGatewayRequest({
    path: '/v1/agents',
    method: 'GET',
    headers: {
      authorization: `Bearer ${token({ tenantId: 'tenant-z' })}`
    },
    tenantId: 'tenant-a',
    workspaceId: 'workspace-1'
  });

  assert.equal(decision.allowed, false);
  assert.equal(decision.status, 403);
}

async function testGatewayRouteNotConfigured(): Promise<void> {
  process.env.GATEWAY_AUTH_SECRET = SECRET;
  clearRoutePolicies();

  const decision = evaluateGatewayRequest({
    path: '/v1/missing',
    method: 'POST',
    headers: {
      authorization: `Bearer ${token()}`
    },
    tenantId: 'tenant-a',
    workspaceId: 'workspace-1'
  });

  assert.equal(decision.allowed, false);
  assert.equal(decision.status, 404);
}

async function testGatewaySettingsCriticalityPolicy(): Promise<void> {
  process.env.GATEWAY_AUTH_SECRET = SECRET;
  clearRoutePolicies();
  registerRoutePolicy({
    path: '/v1/settings/toolkit-criticality/upsert',
    methods: ['POST'],
    requiredRoles: ['workspace_admin']
  });

  const rejected = evaluateGatewayRequest({
    path: '/v1/settings/toolkit-criticality/upsert',
    method: 'POST',
    headers: {
      authorization: `Bearer ${token({ roles: ['workspace_viewer'] })}`
    },
    tenantId: 'tenant-a',
    workspaceId: 'workspace-1'
  });
  assert.equal(rejected.allowed, false);
  assert.equal(rejected.status, 403);

  const accepted = evaluateGatewayRequest({
    path: '/v1/settings/toolkit-criticality/upsert',
    method: 'POST',
    headers: {
      authorization: `Bearer ${token({ roles: ['workspace_admin'] })}`
    },
    tenantId: 'tenant-a',
    workspaceId: 'workspace-1'
  });
  assert.equal(accepted.allowed, true);
  assert.equal(accepted.status, 200);
}

async function run(): Promise<void> {
  await testGatewayPolicyAuthorization();
  await testGatewayRejectsMissingRole();
  await testGatewayRejectsScopeMismatch();
  await testGatewayRouteNotConfigured();
  await testGatewaySettingsCriticalityPolicy();
  console.log('api-gateway tests passed');
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
