import {
  checkTenantActionRateLimit,
  listTenantConnections,
  type TenantActionRateLimitDecision
} from '../../../packages/composio-integration/src';

export interface ActionScope {
  tenantId: string;
  workspaceId: string;
}

export interface ToolkitConnectionCache {
  value?: Record<string, string>;
}

export interface ResolveToolkitConnectionInput extends ActionScope {
  toolkitSlug: string;
  connectedAccountByToolkit?: Record<string, string>;
  cache?: ToolkitConnectionCache;
}

export interface ResolveToolkitConnectionResult {
  connected: boolean;
  connectionId?: string;
  reason: string;
}

export async function resolveActiveToolkitConnection(
  input: ResolveToolkitConnectionInput
): Promise<ResolveToolkitConnectionResult> {
  const fromOverride = input.connectedAccountByToolkit?.[input.toolkitSlug];
  if (fromOverride) {
    return {
      connected: true,
      connectionId: fromOverride,
      reason: 'Connection resolved from provided toolkit map'
    };
  }

  let mapped = input.cache?.value;
  if (!mapped) {
    try {
      const connections = await listTenantConnections({
        tenantId: input.tenantId,
        workspaceId: input.workspaceId
      });
      mapped = {};
      for (const connection of connections) {
        if (connection.status === 'ACTIVE') {
          mapped[connection.toolkitSlug] = connection.connectionId;
        }
      }
      if (input.cache) {
        input.cache.value = mapped;
      }
    } catch {
      return {
        connected: false,
        reason: 'Unable to query tenant connections from Composio'
      };
    }
  }

  const connectionId = mapped[input.toolkitSlug];
  if (!connectionId) {
    return {
      connected: false,
      reason: `No active connection for toolkit ${input.toolkitSlug}`
    };
  }

  return {
    connected: true,
    connectionId,
    reason: 'Active toolkit connection resolved'
  };
}

export function enforceTenantActionRateLimit(input: {
  tenantId: string;
  workspaceId: string;
  actionType: string;
  limitPerMinute?: number;
}): TenantActionRateLimitDecision {
  return checkTenantActionRateLimit({
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    actionType: input.actionType,
    limitPerWindow: Math.max(1, input.limitPerMinute ?? 120),
    windowMs: 60_000
  });
}
