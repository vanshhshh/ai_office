export interface TenantNamespace {
  tenantId: string;
  workspaceId: string;
}

export const DEFAULT_NAMESPACE: TenantNamespace = {
  tenantId: 'public',
  workspaceId: 'default'
};

export function normalizeNamespace(namespace?: Partial<TenantNamespace>): TenantNamespace {
  return {
    tenantId: namespace?.tenantId ?? DEFAULT_NAMESPACE.tenantId,
    workspaceId: namespace?.workspaceId ?? DEFAULT_NAMESPACE.workspaceId
  };
}

export function namespaceKey(namespace: Partial<TenantNamespace>): string {
  const normalized = normalizeNamespace(namespace);
  return `${normalized.tenantId}:${normalized.workspaceId}`;
}
