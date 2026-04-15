import { NextResponse } from 'next/server';

function secureCookie(): boolean {
  return process.env.NODE_ENV === 'production';
}

export function applySessionCookies(
  response: NextResponse,
  input: {
    token: string;
    tenantId: string;
    workspaceId: string;
  }
): void {
  response.cookies.set('ao_auth_token', input.token, {
    httpOnly: true,
    secure: secureCookie(),
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7
  });
  response.cookies.set('ao_tenant_id', input.tenantId, {
    httpOnly: false,
    secure: secureCookie(),
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7
  });
  response.cookies.set('ao_workspace_id', input.workspaceId, {
    httpOnly: false,
    secure: secureCookie(),
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7
  });
}

export function clearSessionCookies(response: NextResponse): void {
  response.cookies.set('ao_auth_token', '', {
    httpOnly: true,
    secure: secureCookie(),
    sameSite: 'lax',
    path: '/',
    maxAge: 0
  });
  response.cookies.set('ao_tenant_id', '', {
    httpOnly: false,
    secure: secureCookie(),
    sameSite: 'lax',
    path: '/',
    maxAge: 0
  });
  response.cookies.set('ao_workspace_id', '', {
    httpOnly: false,
    secure: secureCookie(),
    sameSite: 'lax',
    path: '/',
    maxAge: 0
  });
}

