import { enforceGatewayRequest } from '../../../../packages/gateway-middleware/src';

export interface RoutePolicy {
  path: string;
  methods: string[];
  requiredRoles?: string[];
}

export interface GatewayInput {
  path: string;
  method: string;
  headers: Record<string, string | undefined>;
  tenantId: string;
  workspaceId: string;
}

export interface GatewayEvaluation {
  status: number;
  allowed: boolean;
  reason: string;
  forwardedHeaders?: Record<string, string>;
  routePolicy?: RoutePolicy;
}

const policies = new Map<string, RoutePolicy>();

function policyKey(path: string, method: string): string {
  return `${method.toUpperCase()}:${path}`;
}

function secretFromEnv(): string {
  const secret = process.env.GATEWAY_AUTH_SECRET?.trim();
  if (!secret) {
    throw new Error('GATEWAY_AUTH_SECRET is required for API gateway authorization');
  }

  return secret;
}

export function registerRoutePolicy(policy: RoutePolicy): void {
  for (const method of policy.methods) {
    policies.set(policyKey(policy.path, method), {
      ...policy,
      methods: [...policy.methods]
    });
  }
}

export function listRoutePolicies(): RoutePolicy[] {
  const unique = new Map<string, RoutePolicy>();
  for (const policy of policies.values()) {
    unique.set(policy.path, policy);
  }

  return Array.from(unique.values());
}

export function clearRoutePolicies(): void {
  policies.clear();
}

export function evaluateGatewayRequest(input: GatewayInput): GatewayEvaluation {
  if (!input.tenantId || !input.workspaceId) {
    return {
      status: 403,
      allowed: false,
      reason: 'Missing tenant_id or workspace_id in gateway request scope'
    };
  }

  const routePolicy = policies.get(policyKey(input.path, input.method));
  if (!routePolicy) {
    return {
      status: 404,
      allowed: false,
      reason: `No route policy configured for ${input.method} ${input.path}`
    };
  }

  const auth = enforceGatewayRequest(
    {
      path: input.path,
      method: input.method,
      headers: input.headers,
      tenantId: input.tenantId,
      workspaceId: input.workspaceId,
      requiredRoles: routePolicy.requiredRoles
    },
    secretFromEnv()
  );

  if (!auth.allowed) {
    return {
      status: auth.status,
      allowed: false,
      reason: auth.reason,
      routePolicy
    };
  }

  return {
    status: 200,
    allowed: true,
    reason: 'Gateway request authorized',
    forwardedHeaders: auth.forwardedHeaders,
    routePolicy
  };
}

registerRoutePolicy({
  path: '/v1/dashboard',
  methods: ['GET'],
  requiredRoles: ['workspace_viewer']
});
registerRoutePolicy({
  path: '/v1/agents',
  methods: ['GET'],
  requiredRoles: ['workspace_viewer']
});
registerRoutePolicy({
  path: '/v1/autonomy',
  methods: ['GET'],
  requiredRoles: ['workspace_viewer']
});
registerRoutePolicy({
  path: '/v1/billing/usage',
  methods: ['GET'],
  requiredRoles: ['billing_admin']
});
registerRoutePolicy({
  path: '/v1/billing/portal-session',
  methods: ['POST'],
  requiredRoles: ['billing_admin']
});
registerRoutePolicy({
  path: '/v1/audit/events',
  methods: ['GET'],
  requiredRoles: ['security_admin']
});
registerRoutePolicy({
  path: '/v1/integrations/available-toolkits',
  methods: ['GET'],
  requiredRoles: ['workspace_viewer']
});
registerRoutePolicy({
  path: '/v1/integrations/initiate-connect',
  methods: ['POST'],
  requiredRoles: ['workspace_operator']
});
registerRoutePolicy({
  path: '/v1/integrations/callback',
  methods: ['GET'],
  requiredRoles: ['workspace_operator']
});
registerRoutePolicy({
  path: '/v1/integrations/my-connections',
  methods: ['GET'],
  requiredRoles: ['workspace_viewer']
});
registerRoutePolicy({
  path: '/v1/integrations/disconnect',
  methods: ['DELETE'],
  requiredRoles: ['workspace_operator']
});
registerRoutePolicy({
  path: '/v1/integrations/overview',
  methods: ['GET'],
  requiredRoles: ['workspace_viewer']
});
registerRoutePolicy({
  path: '/v1/integrations/reconnect',
  methods: ['POST'],
  requiredRoles: ['workspace_operator']
});
registerRoutePolicy({
  path: '/v1/integrations/custom-api-keys',
  methods: ['GET', 'POST', 'DELETE'],
  requiredRoles: ['workspace_operator']
});
registerRoutePolicy({
  path: '/v1/integrations/mcp-export',
  methods: ['POST'],
  requiredRoles: ['workspace_operator']
});
registerRoutePolicy({
  path: '/v1/integrations/fallback-slo',
  methods: ['GET'],
  requiredRoles: ['workspace_viewer']
});
registerRoutePolicy({
  path: '/v1/onboarding/signup',
  methods: ['POST'],
  requiredRoles: ['workspace_operator']
});
registerRoutePolicy({
  path: '/v1/onboarding/workspace',
  methods: ['POST'],
  requiredRoles: ['workspace_operator']
});
registerRoutePolicy({
  path: '/v1/onboarding/connect-tools',
  methods: ['POST'],
  requiredRoles: ['workspace_operator']
});
registerRoutePolicy({
  path: '/v1/onboarding/first-goal',
  methods: ['POST'],
  requiredRoles: ['workspace_operator']
});
registerRoutePolicy({
  path: '/v1/onboarding/demo-cycle',
  methods: ['POST'],
  requiredRoles: ['workspace_operator']
});
registerRoutePolicy({
  path: '/v1/onboarding/demo-cycle/stream',
  methods: ['POST'],
  requiredRoles: ['workspace_operator']
});
registerRoutePolicy({
  path: '/v1/onboarding/demo-cycle/events',
  methods: ['GET'],
  requiredRoles: ['workspace_viewer']
});
registerRoutePolicy({
  path: '/v1/settings/toolkit-criticality',
  methods: ['GET', 'DELETE'],
  requiredRoles: ['workspace_admin']
});
registerRoutePolicy({
  path: '/v1/settings/toolkit-criticality/upsert',
  methods: ['POST'],
  requiredRoles: ['workspace_admin']
});
registerRoutePolicy({
  path: '/v1/prompt/weekly-auto-upgrade',
  methods: ['POST'],
  requiredRoles: ['workspace_admin']
});
