import { headers } from 'next/headers';
import { ApiClient } from './api';
import { getTenantScope } from './tenant-scope';

export async function createServerApiClient(): Promise<ApiClient> {
  const headerStore = await headers();
  const cookie = headerStore.get('cookie')?.trim();
  const auth = headerStore.get('authorization')?.trim();
  const tenantId = headerStore.get('x-tenant-id')?.trim();
  const workspaceId = headerStore.get('x-workspace-id')?.trim();

  const requestHeaders: Record<string, string> = {};
  if (cookie) {
    requestHeaders.cookie = cookie;
  }
  if (auth) {
    requestHeaders.authorization = auth;
  }
  if (tenantId) {
    requestHeaders['x-tenant-id'] = tenantId;
  }
  if (workspaceId) {
    requestHeaders['x-workspace-id'] = workspaceId;
  }

  return new ApiClient({
    headers: requestHeaders
  });
}

export async function getServerScope() {
  return getTenantScope();
}
