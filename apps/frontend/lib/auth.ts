import type { NextRequest } from 'next/server';

export interface AuthClaims {
  sub?: string;
  email?: string;
  tenantId?: string;
  workspaceId?: string;
  role?: string;
}

function decodeBase64Url(input: string): string {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
  return Buffer.from(padded, 'base64').toString('utf8');
}

export function parseJwtClaims(token: string | undefined): AuthClaims | undefined {
  if (!token) {
    return undefined;
  }

  const parts = token.split('.');
  if (parts.length < 2) {
    return undefined;
  }

  try {
    const payloadRaw = decodeBase64Url(parts[1] ?? '');
    const payload = JSON.parse(payloadRaw) as Record<string, unknown>;
    return {
      sub: typeof payload.sub === 'string' ? payload.sub : undefined,
      email: typeof payload.email === 'string' ? payload.email : undefined,
      tenantId:
        typeof payload.tenantId === 'string'
          ? payload.tenantId
          : typeof payload.tenant_id === 'string'
            ? payload.tenant_id
            : undefined,
      workspaceId:
        typeof payload.workspaceId === 'string'
          ? payload.workspaceId
          : typeof payload.workspace_id === 'string'
            ? payload.workspace_id
            : undefined,
      role: typeof payload.role === 'string' ? payload.role : undefined
    };
  } catch {
    return undefined;
  }
}

export function getAuthTokenFromRequest(request: NextRequest): string | undefined {
  return (
    request.cookies.get('ao_auth_token')?.value ??
    request.headers.get('authorization')?.replace(/^Bearer\s+/i, '') ??
    undefined
  );
}