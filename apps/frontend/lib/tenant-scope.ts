import { cookies, headers } from 'next/headers';

export interface TenantScope {
  tenantId: string;
  workspaceId: string;
}

export async function getTenantScope(): Promise<TenantScope> {
  const cookieStore = await cookies();
  const headerStore = await headers();

  const tenantId =
    headerStore.get('x-tenant-id') ??
    cookieStore.get('ao_tenant_id')?.value;
  const workspaceId =
    headerStore.get('x-workspace-id') ??
    cookieStore.get('ao_workspace_id')?.value;

  if (!tenantId || !workspaceId) {
    throw new Error('Tenant scope is missing. Ensure JWT claims include tenant and workspace.');
  }

  return {
    tenantId,
    workspaceId
  };
}
