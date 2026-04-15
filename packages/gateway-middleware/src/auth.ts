import { createHmac, timingSafeEqual } from 'node:crypto';

export interface TenantClaims {
  sub: string;
  tenantId: string;
  workspaceId: string;
  roles: string[];
  iat?: number;
  exp?: number;
  [key: string]: unknown;
}

export interface AuthContext {
  token: string;
  claims: TenantClaims;
}

export interface ScopeRequirement {
  tenantId: string;
  workspaceId: string;
  requiredRoles?: string[];
}

export interface AuthDecision {
  allowed: boolean;
  status: 200 | 401 | 403;
  reason: string;
  context?: AuthContext;
}

interface JwtHeader {
  alg: string;
  typ: string;
}

const DEFAULT_CLOCK_SKEW_SEC = 60;

function base64UrlEncode(value: string): string {
  return Buffer.from(value, 'utf8')
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function base64UrlDecode(value: string): string {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
  const padLength = (4 - (normalized.length % 4)) % 4;
  const padded = `${normalized}${'='.repeat(padLength)}`;
  return Buffer.from(padded, 'base64').toString('utf8');
}

function parseTokenParts(token: string): { header: JwtHeader; payload: Record<string, unknown>; signature: string; signingInput: string } {
  const parts = token.split('.');
  if (parts.length !== 3) {
    throw new Error('Invalid JWT format');
  }

  const [encodedHeader, encodedPayload, signature] = parts;
  const header = JSON.parse(base64UrlDecode(encodedHeader)) as JwtHeader;
  const payload = JSON.parse(base64UrlDecode(encodedPayload)) as Record<string, unknown>;
  return {
    header,
    payload,
    signature,
    signingInput: `${encodedHeader}.${encodedPayload}`
  };
}

function hmacSha256(input: string, secret: string): string {
  return createHmac('sha256', secret)
    .update(input)
    .digest('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

export function signJwtHs256(payload: Record<string, unknown>, secret: string): string {
  const header: JwtHeader = {
    alg: 'HS256',
    typ: 'JWT'
  };

  const encodedHeader = base64UrlEncode(JSON.stringify(header));
  const encodedPayload = base64UrlEncode(JSON.stringify(payload));
  const signingInput = `${encodedHeader}.${encodedPayload}`;
  const signature = hmacSha256(signingInput, secret);

  return `${signingInput}.${signature}`;
}

function normalizeClaims(payload: Record<string, unknown>): TenantClaims {
  const tenantId = String(payload.tenantId ?? payload.tenant_id ?? '');
  const workspaceId = String(payload.workspaceId ?? payload.workspace_id ?? '');
  const sub = String(payload.sub ?? '');
  const rolesRaw = payload.roles;
  const roles = Array.isArray(rolesRaw) ? rolesRaw.map((role) => String(role)) : [];

  if (!sub || !tenantId || !workspaceId) {
    throw new Error('Missing required claims: sub, tenantId/workspaceId');
  }

  return {
    ...payload,
    sub,
    tenantId,
    workspaceId,
    roles,
    iat: typeof payload.iat === 'number' ? payload.iat : undefined,
    exp: typeof payload.exp === 'number' ? payload.exp : undefined
  };
}

export function verifyJwtHs256(
  token: string,
  secret: string,
  options?: { nowSec?: number; clockSkewSec?: number }
): TenantClaims {
  const { header, payload, signature, signingInput } = parseTokenParts(token);
  if (header.alg !== 'HS256') {
    throw new Error(`Unsupported JWT alg: ${header.alg}`);
  }

  const expected = hmacSha256(signingInput, secret);
  const expectedBuffer = Buffer.from(expected);
  const actualBuffer = Buffer.from(signature);

  if (expectedBuffer.length !== actualBuffer.length || !timingSafeEqual(expectedBuffer, actualBuffer)) {
    throw new Error('Invalid JWT signature');
  }

  const claims = normalizeClaims(payload);
  const nowSec = options?.nowSec ?? Math.floor(Date.now() / 1000);
  const clockSkewSec = options?.clockSkewSec ?? DEFAULT_CLOCK_SKEW_SEC;

  if (typeof claims.exp === 'number' && nowSec > claims.exp + clockSkewSec) {
    throw new Error('JWT expired');
  }

  return claims;
}

export function extractBearerToken(headers: Record<string, string | undefined>): string | undefined {
  const authHeader = headers.authorization ?? headers.Authorization;
  if (!authHeader) {
    return undefined;
  }

  const [scheme, token] = authHeader.split(' ');
  if (!scheme || !token || scheme.toLowerCase() !== 'bearer') {
    return undefined;
  }

  return token.trim();
}

export function authenticateRequest(
  headers: Record<string, string | undefined>,
  secret: string
): AuthDecision {
  const token = extractBearerToken(headers);
  if (!token) {
    return {
      allowed: false,
      status: 401,
      reason: 'Missing bearer token'
    };
  }

  try {
    const claims = verifyJwtHs256(token, secret);
    return {
      allowed: true,
      status: 200,
      reason: 'Authenticated',
      context: {
        token,
        claims
      }
    };
  } catch (error) {
    return {
      allowed: false,
      status: 401,
      reason: error instanceof Error ? error.message : 'Invalid token'
    };
  }
}

export function enforceScope(
  context: AuthContext,
  requirement: Omit<ScopeRequirement, 'requiredRoles'>
): AuthDecision {
  if (context.claims.tenantId !== requirement.tenantId) {
    return {
      allowed: false,
      status: 403,
      reason: 'Tenant claim does not match target scope'
    };
  }

  if (context.claims.workspaceId !== requirement.workspaceId) {
    return {
      allowed: false,
      status: 403,
      reason: 'Workspace claim does not match target scope'
    };
  }

  return {
    allowed: true,
    status: 200,
    reason: 'Scope check passed',
    context
  };
}

export function enforceRoles(context: AuthContext, requiredRoles: string[]): AuthDecision {
  const missingRoles = requiredRoles.filter((role) => !context.claims.roles.includes(role));
  if (missingRoles.length > 0) {
    return {
      allowed: false,
      status: 403,
      reason: `Missing required roles: ${missingRoles.join(', ')}`
    };
  }

  return {
    allowed: true,
    status: 200,
    reason: 'Role check passed',
    context
  };
}

export function authorizeRequest(input: {
  headers: Record<string, string | undefined>;
  secret: string;
  requirement: ScopeRequirement;
}): AuthDecision {
  const auth = authenticateRequest(input.headers, input.secret);
  if (!auth.allowed || !auth.context) {
    return auth;
  }

  const scopeDecision = enforceScope(auth.context, {
    tenantId: input.requirement.tenantId,
    workspaceId: input.requirement.workspaceId
  });
  if (!scopeDecision.allowed || !scopeDecision.context) {
    return scopeDecision;
  }

  const requiredRoles = input.requirement.requiredRoles ?? [];
  if (requiredRoles.length === 0) {
    return scopeDecision;
  }

  return enforceRoles(scopeDecision.context, requiredRoles);
}
