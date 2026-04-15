import assert from 'node:assert/strict';
import {
  enforceGatewayRequest,
  extractBearerToken,
  signJwtHs256,
  verifyJwtHs256
} from '../src';

const SECRET = 'test-secret-key';

function buildToken(input?: Partial<{ tenantId: string; workspaceId: string; roles: string[] }>): string {
  const now = Math.floor(Date.now() / 1000);
  return signJwtHs256(
    {
      sub: 'user-1',
      tenantId: input?.tenantId ?? 'tenant-a',
      workspaceId: input?.workspaceId ?? 'workspace-1',
      roles: input?.roles ?? ['workspace_admin'],
      iat: now,
      exp: now + 3600
    },
    SECRET
  );
}

async function testJwtSignAndVerify(): Promise<void> {
  const token = buildToken();
  const claims = verifyJwtHs256(token, SECRET);
  assert.equal(claims.tenantId, 'tenant-a');
  assert.equal(claims.workspaceId, 'workspace-1');
}

async function testBearerExtraction(): Promise<void> {
  const token = buildToken();
  const extracted = extractBearerToken({
    authorization: `Bearer ${token}`
  });
  assert.equal(extracted, token);
}

async function testGatewayAuthorization(): Promise<void> {
  const token = buildToken({ roles: ['workspace_admin', 'billing_admin'] });
  const response = enforceGatewayRequest(
    {
      path: '/v1/billing/summary',
      method: 'GET',
      headers: {
        authorization: `Bearer ${token}`
      },
      tenantId: 'tenant-a',
      workspaceId: 'workspace-1',
      requiredRoles: ['billing_admin']
    },
    SECRET
  );

  assert.equal(response.allowed, true);
  assert.equal(response.status, 200);
  assert.equal(response.forwardedHeaders?.['x-tenant-id'], 'tenant-a');
}

async function testGatewayRejectsScopeMismatch(): Promise<void> {
  const token = buildToken({ tenantId: 'tenant-z' });
  const response = enforceGatewayRequest(
    {
      path: '/v1/agents',
      method: 'GET',
      headers: {
        authorization: `Bearer ${token}`
      },
      tenantId: 'tenant-a',
      workspaceId: 'workspace-1'
    },
    SECRET
  );

  assert.equal(response.allowed, false);
  assert.equal(response.status, 403);
}

async function testGatewayRejectsMissingRole(): Promise<void> {
  const token = buildToken({ roles: ['viewer'] });
  const response = enforceGatewayRequest(
    {
      path: '/v1/billing/summary',
      method: 'GET',
      headers: {
        authorization: `Bearer ${token}`
      },
      tenantId: 'tenant-a',
      workspaceId: 'workspace-1',
      requiredRoles: ['billing_admin']
    },
    SECRET
  );

  assert.equal(response.allowed, false);
  assert.equal(response.status, 403);
}

async function run(): Promise<void> {
  await testJwtSignAndVerify();
  await testBearerExtraction();
  await testGatewayAuthorization();
  await testGatewayRejectsScopeMismatch();
  await testGatewayRejectsMissingRole();
  console.log('gateway-middleware tests passed');
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
