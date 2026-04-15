import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { signJwtHs256, verifyJwtHs256, type TenantClaims } from '../../../../packages/gateway-middleware/src/auth';

export interface AuthenticatedUserClaims extends TenantClaims {
  email?: string;
  name?: string;
}

export interface SessionCookieScope {
  tenantId: string;
  workspaceId: string;
}

function derivePasswordHash(password: string, salt: string): string {
  return scryptSync(password, salt, 64).toString('hex');
}

export function hashPassword(password: string): string {
  const normalized = password.trim();
  if (normalized.length < 8) {
    throw new Error('Password must be at least 8 characters');
  }

  const salt = randomBytes(16).toString('hex');
  const hash = derivePasswordHash(normalized, salt);
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, expectedHash] = storedHash.split(':');
  if (!salt || !expectedHash) {
    return false;
  }

  const actualHash = derivePasswordHash(password.trim(), salt);
  const expected = Buffer.from(expectedHash, 'hex');
  const actual = Buffer.from(actualHash, 'hex');
  if (expected.length !== actual.length) {
    return false;
  }

  return timingSafeEqual(expected, actual);
}

export function createJwtToken(input: {
  secret: string;
  userId: string;
  email: string;
  tenantId: string;
  workspaceId: string;
  roles: string[];
  name?: string;
  expiresInSeconds?: number;
}): string {
  const now = Math.floor(Date.now() / 1000);
  const exp = now + (input.expiresInSeconds ?? 60 * 60 * 24 * 7);
  return signJwtHs256(
    {
      sub: input.userId,
      email: input.email,
      name: input.name,
      tenantId: input.tenantId,
      workspaceId: input.workspaceId,
      roles: input.roles,
      iat: now,
      exp
    },
    input.secret
  );
}

function parseCookieHeader(header: string | null): Record<string, string> {
  if (!header) {
    return {};
  }

  const pairs = header.split(';');
  const result: Record<string, string> = {};
  for (const pair of pairs) {
    const [rawKey, ...rawValue] = pair.trim().split('=');
    if (!rawKey) {
      continue;
    }

    result[rawKey] = decodeURIComponent(rawValue.join('='));
  }

  return result;
}

export function getBearerOrCookieToken(request: Request): string | undefined {
  const authorization = request.headers.get('authorization') ?? '';
  if (authorization.toLowerCase().startsWith('bearer ')) {
    return authorization.slice('bearer '.length).trim();
  }

  const cookies = parseCookieHeader(request.headers.get('cookie'));
  return cookies.ao_auth_token;
}

export function verifyRequestClaims(request: Request, secret: string): AuthenticatedUserClaims {
  const token = getBearerOrCookieToken(request);
  if (!token) {
    throw new Error('Missing authentication token');
  }

  return verifyJwtHs256(token, secret) as AuthenticatedUserClaims;
}

export function tenantScopeFromClaims(claims: AuthenticatedUserClaims): SessionCookieScope {
  return {
    tenantId: claims.tenantId,
    workspaceId: claims.workspaceId
  };
}
