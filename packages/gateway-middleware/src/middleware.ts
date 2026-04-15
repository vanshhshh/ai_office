import {
  authorizeRequest,
  type AuthDecision,
  type TenantClaims
} from './auth';

export interface GatewayRequest {
  path: string;
  method: string;
  headers: Record<string, string | undefined>;
  tenantId: string;
  workspaceId: string;
  requiredRoles?: string[];
}

export interface GatewayResponse {
  status: number;
  allowed: boolean;
  reason: string;
  forwardedHeaders?: Record<string, string>;
  claims?: TenantClaims;
}

export function enforceGatewayRequest(
  request: GatewayRequest,
  secret: string
): GatewayResponse {
  const decision: AuthDecision = authorizeRequest({
    headers: request.headers,
    secret,
    requirement: {
      tenantId: request.tenantId,
      workspaceId: request.workspaceId,
      requiredRoles: request.requiredRoles
    }
  });

  if (!decision.allowed || !decision.context) {
    return {
      status: decision.status,
      allowed: false,
      reason: decision.reason
    };
  }

  return {
    status: 200,
    allowed: true,
    reason: 'Gateway authorization successful',
    claims: decision.context.claims,
    forwardedHeaders: {
      'x-auth-sub': decision.context.claims.sub,
      'x-tenant-id': decision.context.claims.tenantId,
      'x-workspace-id': decision.context.claims.workspaceId,
      'x-auth-roles': decision.context.claims.roles.join(',')
    }
  };
}
