import { NextResponse, type NextRequest } from 'next/server';

const PUBLIC_PATHS = new Set<string>(['/', '/auth', '/onboarding', '/marketplace']);
const PROTECTED_PREFIXES = ['/control-plane', '/settings'];
const LEGACY_PROTECTED_PREFIXES = ['/dashboard', '/analytics', '/autonomy-control', '/agents'];

function decodeBase64Url(value: string): string | undefined {
  try {
    const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
    const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4);
    return atob(padded);
  } catch {
    return undefined;
  }
}

function getJwtClaims(token: string | undefined): Record<string, unknown> | undefined {
  if (!token) {
    return undefined;
  }

  const parts = token.split('.');
  if (parts.length < 2) {
    return undefined;
  }

  const payload = decodeBase64Url(parts[1] ?? '');
  if (!payload) {
    return undefined;
  }

  try {
    return JSON.parse(payload) as Record<string, unknown>;
  } catch {
    return undefined;
  }
}

function getToken(request: NextRequest): string | undefined {
  return (
    request.cookies.get('ao_auth_token')?.value ??
    request.headers.get('authorization')?.replace(/^Bearer\s+/i, '') ??
    undefined
  );
}

function isProtectedPath(pathname: string): boolean {
  for (const prefix of PROTECTED_PREFIXES) {
    if (pathname === prefix || pathname.startsWith(`${prefix}/`)) {
      return true;
    }
  }

  for (const prefix of LEGACY_PROTECTED_PREFIXES) {
    if (pathname === prefix || pathname.startsWith(`${prefix}/`)) {
      return true;
    }
  }

  return false;
}

function getTenantId(request: NextRequest, claims: Record<string, unknown> | undefined): string {
  const fromClaims =
    (typeof claims?.tenantId === 'string' ? claims.tenantId : undefined) ??
    (typeof claims?.tenant_id === 'string' ? claims.tenant_id : undefined);

  return fromClaims ?? request.cookies.get('ao_tenant_id')?.value ?? '';
}

function getWorkspaceId(request: NextRequest, claims: Record<string, unknown> | undefined): string {
  const fromClaims =
    (typeof claims?.workspaceId === 'string' ? claims.workspaceId : undefined) ??
    (typeof claims?.workspace_id === 'string' ? claims.workspace_id : undefined);

  return fromClaims ?? request.cookies.get('ao_workspace_id')?.value ?? '';
}

export function proxy(request: NextRequest): NextResponse {
  const { pathname } = request.nextUrl;
  const token = getToken(request);
  const claims = getJwtClaims(token);
  const isProtected = isProtectedPath(pathname);

  if (isProtected && !token) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = '/auth';
    redirectUrl.searchParams.set('mode', 'login');
    redirectUrl.searchParams.set('next', pathname);
    return NextResponse.redirect(redirectUrl);
  }

  if (
    PUBLIC_PATHS.has(pathname) &&
    (pathname === '/auth' || pathname === '/onboarding') &&
    token
  ) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = '/control-plane/dashboard';
    return NextResponse.redirect(redirectUrl);
  }

  const tenantId = getTenantId(request, claims);
  const workspaceId = getWorkspaceId(request, claims);
  if (isProtected && (!tenantId || !workspaceId)) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = '/auth';
    redirectUrl.searchParams.set('mode', 'login');
    redirectUrl.searchParams.set('next', pathname);
    redirectUrl.searchParams.set('reason', 'missing_scope');
    return NextResponse.redirect(redirectUrl);
  }

  const requestHeaders = new Headers(request.headers);
  if (tenantId) {
    requestHeaders.set('x-tenant-id', tenantId);
  }
  if (workspaceId) {
    requestHeaders.set('x-workspace-id', workspaceId);
  }

  if (typeof claims?.sub === 'string') {
    requestHeaders.set('x-user-id', claims.sub);
  }

  return NextResponse.next({
    request: {
      headers: requestHeaders
    }
  });
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)']
};
