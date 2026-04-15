export interface TenantScope {
  tenantId: string;
  workspaceId: string;
}

export function scopeKey(scope: TenantScope): string {
  return `${scope.tenantId}:${scope.workspaceId}`;
}

export function ensureScope(scope: Partial<TenantScope>): TenantScope {
  if (!scope.tenantId || !scope.workspaceId) {
    throw new Error('tenantId and workspaceId are required scope attributes');
  }

  return {
    tenantId: scope.tenantId,
    workspaceId: scope.workspaceId
  };
}
