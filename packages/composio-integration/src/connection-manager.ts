import { getComposioClient } from './composio-client';
import { composioUserIdForTenant } from './tool-loader';
import type {
  ComposioConnectedAccountLike,
  ComposioConnection,
  ComposioConnectionRequestLike,
  ComposioConnectionStatus,
  ComposioMcpSessionLike,
  ComposioToolkit,
  ComposioToolkitsListLike,
  McpServerExport,
  TenantActionRateLimitDecision,
  TenantActionRateLimitInput,
  ToolkitAuthorizationRequest,
  ToolkitAuthorizationResponse
} from './types';

const DEFAULT_RATE_LIMIT_WINDOW_MS = 60_000;
const actionRateState = new Map<
  string,
  {
    windowStartedAt: number;
    count: number;
  }
>();

function normalizeStatus(status: string | undefined): ComposioConnectionStatus {
  switch (status) {
    case 'INITIALIZING':
    case 'INITIATED':
    case 'ACTIVE':
    case 'FAILED':
    case 'EXPIRED':
    case 'INACTIVE':
      return status;
    default:
      return 'INACTIVE';
  }
}

function toToolkitRecords(raw: ComposioToolkitsListLike | unknown): ComposioToolkit[] {
  if (!raw || typeof raw !== 'object' || !('items' in raw)) {
    return [];
  }

  const items = (raw as ComposioToolkitsListLike).items ?? [];
  return items
    .filter((item): item is NonNullable<typeof item> => Boolean(item?.slug && item?.name))
    .map((item) => ({
      slug: item.slug ?? '',
      name: item.name ?? '',
      description: item.meta?.description,
      logoUrl: item.meta?.logo,
      categories: (item.meta?.categories ?? [])
        .map((category) => category.slug ?? category.name ?? '')
        .filter((value) => value.length > 0),
      authSchemes: [
        ...(item.authSchemes ?? []),
        ...(item.composioManagedAuthSchemes ?? [])
      ],
      toolsCount: item.meta?.toolsCount ?? 0,
      triggersCount: item.meta?.triggersCount ?? 0
    }));
}

function mapConnection(
  tenantId: string,
  workspaceId: string,
  account: ComposioConnectedAccountLike
): ComposioConnection {
  return {
    tenantId,
    workspaceId,
    userId: composioUserIdForTenant(tenantId),
    toolkitSlug: account.toolkit?.slug ?? 'unknown',
    connectionId: account.id,
    status: normalizeStatus(account.status),
    scopes: [],
    authConfigId: account.authConfig?.id,
    connectedAt: account.createdAt ?? new Date().toISOString(),
    updatedAt: account.updatedAt ?? new Date().toISOString()
  };
}

export async function listAvailableToolkits(limit = 50): Promise<ComposioToolkit[]> {
  const composio = getComposioClient();
  const response = await composio.toolkits.get({
    limit
  });
  return toToolkitRecords(response);
}

export async function initiateToolkitConnection(
  request: ToolkitAuthorizationRequest
): Promise<ToolkitAuthorizationResponse> {
  const composio = getComposioClient();
  const userId = composioUserIdForTenant(request.tenantId);

  let connectionRequest: ComposioConnectionRequestLike;
  if (request.authConfigId) {
    connectionRequest = await composio.connectedAccounts.link(userId, request.authConfigId, {
      callbackUrl: request.callbackUrl
    });
  } else {
    connectionRequest = await composio.toolkits.authorize(
      userId,
      request.toolkitSlug,
      request.authConfigId
    );
  }

  return {
    connectionId: connectionRequest.id,
    status: normalizeStatus(connectionRequest.status),
    redirectUrl: connectionRequest.redirectUrl ?? undefined,
    toolkitSlug: request.toolkitSlug,
    userId
  };
}

export async function listTenantConnections(input: {
  tenantId: string;
  workspaceId: string;
}): Promise<ComposioConnection[]> {
  const composio = getComposioClient();
  const response = await composio.connectedAccounts.list({
    userIds: [composioUserIdForTenant(input.tenantId)]
  });

  return (response.items ?? []).map((account) =>
    mapConnection(input.tenantId, input.workspaceId, account)
  );
}

export async function listActiveTenantConnections(input: {
  tenantId: string;
  workspaceId: string;
}): Promise<ComposioConnection[]> {
  const connections = await listTenantConnections(input);
  return connections.filter((connection) => connection.status === 'ACTIVE');
}

export async function findActiveConnectionByToolkit(input: {
  tenantId: string;
  workspaceId: string;
  toolkitSlug: string;
}): Promise<ComposioConnection | undefined> {
  const active = await listActiveTenantConnections({
    tenantId: input.tenantId,
    workspaceId: input.workspaceId
  });
  return active.find((connection) => connection.toolkitSlug === input.toolkitSlug);
}

export async function hasActiveConnectionForToolkit(input: {
  tenantId: string;
  workspaceId: string;
  toolkitSlug: string;
}): Promise<boolean> {
  const connection = await findActiveConnectionByToolkit(input);
  return Boolean(connection);
}

function rateLimitKey(input: {
  tenantId: string;
  workspaceId: string;
  actionType: string;
}): string {
  return `${input.tenantId}:${input.workspaceId}:${input.actionType}`;
}

export function resetTenantActionRateLimits(): void {
  actionRateState.clear();
}

export function checkTenantActionRateLimit(
  input: TenantActionRateLimitInput
): TenantActionRateLimitDecision {
  const windowMs = input.windowMs ?? DEFAULT_RATE_LIMIT_WINDOW_MS;
  const sanitizedLimit = Math.max(1, Math.floor(input.limitPerWindow));
  const key = rateLimitKey(input);
  const now = Date.now();
  const existing = actionRateState.get(key);

  if (!existing || now - existing.windowStartedAt >= windowMs) {
    actionRateState.set(key, {
      windowStartedAt: now,
      count: 1
    });
    return {
      allowed: true,
      remainingInWindow: sanitizedLimit - 1,
      reason: 'Rate limit check passed',
      limitPerWindow: sanitizedLimit,
      windowMs
    };
  }

  if (existing.count >= sanitizedLimit) {
    return {
      allowed: false,
      remainingInWindow: 0,
      reason: `Tenant action rate limit exceeded for ${input.actionType}`,
      limitPerWindow: sanitizedLimit,
      windowMs
    };
  }

  existing.count += 1;
  actionRateState.set(key, existing);
  return {
    allowed: true,
    remainingInWindow: sanitizedLimit - existing.count,
    reason: 'Rate limit check passed',
    limitPerWindow: sanitizedLimit,
    windowMs
  };
}

export async function getConnectionById(input: {
  tenantId: string;
  workspaceId: string;
  connectionId: string;
}): Promise<ComposioConnection> {
  const composio = getComposioClient();
  const account = await composio.connectedAccounts.get(input.connectionId);
  return mapConnection(input.tenantId, input.workspaceId, account);
}

export async function disconnectTenantConnection(connectionId: string): Promise<void> {
  const composio = getComposioClient();
  await composio.connectedAccounts.delete(connectionId);
}

export async function exportTenantMcpServer(input: {
  tenantId: string;
  workspaceId: string;
  toolkits: string[];
}): Promise<McpServerExport> {
  const composio = getComposioClient();
  const userId = composioUserIdForTenant(input.tenantId);
  const session = (await composio.create(userId, {
    toolkits: input.toolkits,
    manageConnections: true,
    waitForConnections: false
  })) as ComposioMcpSessionLike;

  return {
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    toolkits: input.toolkits,
    sessionId: session.sessionId,
    url: session.mcp.url,
    headers: session.mcp.headers ?? {}
  };
}
