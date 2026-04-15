export type ToolkitSlug = string;

export type ComposioConnectionStatus =
  | 'INITIALIZING'
  | 'INITIATED'
  | 'ACTIVE'
  | 'FAILED'
  | 'EXPIRED'
  | 'INACTIVE'
  | 'DISCONNECTED';

export interface ComposioToolkit {
  slug: ToolkitSlug;
  name: string;
  description?: string;
  logoUrl?: string;
  categories: string[];
  authSchemes: string[];
  toolsCount: number;
  triggersCount: number;
}

export interface ComposioConnection {
  tenantId: string;
  workspaceId: string;
  userId: string;
  toolkitSlug: ToolkitSlug;
  connectionId: string;
  status: ComposioConnectionStatus;
  scopes: string[];
  redirectUrl?: string;
  authConfigId?: string;
  connectedAt: string;
  updatedAt: string;
}

export interface TenantToolRequest {
  tenantId: string;
  workspaceId: string;
  toolkits: ToolkitSlug[];
  allowedTools?: string[];
}

export interface LoadedComposioTools {
  tenantId: string;
  workspaceId: string;
  userId: string;
  toolkits: ToolkitSlug[];
  tools: unknown[];
  loadedAt: string;
}

export interface ToolExecutionRequest {
  tenantId: string;
  workspaceId: string;
  toolSlug: string;
  arguments: Record<string, unknown>;
  connectedAccountId?: string;
  version?: string;
  dangerouslySkipVersionCheck?: boolean;
  actionType?: string;
  toolkitSlug?: string;
  objectiveId?: string;
  goalId?: string;
  engineId?: string;
  agentId?: string;
  priority?: 'critical' | 'high' | 'normal' | 'low';
  executionMode?: 'real';
  source?: 'external_action';
  traceId?: string;
}

export interface ToolExecutionResult {
  successful: boolean;
  data: Record<string, unknown>;
  error?: string;
  logId?: string;
}

export interface ToolkitAuthorizationRequest {
  tenantId: string;
  workspaceId: string;
  toolkitSlug: ToolkitSlug;
  callbackUrl?: string;
  authConfigId?: string;
}

export interface ToolkitAuthorizationResponse {
  connectionId: string;
  status: ComposioConnectionStatus;
  redirectUrl?: string;
  toolkitSlug: ToolkitSlug;
  userId: string;
}

export interface CustomApiKeyRecord {
  tenantId: string;
  workspaceId: string;
  integrationSlug: string;
  label: string;
  maskedKey: string;
  keyRef: string;
  status: 'active' | 'revoked';
  createdAt: string;
  updatedAt: string;
}

export interface McpServerExport {
  tenantId: string;
  workspaceId: string;
  toolkits: ToolkitSlug[];
  sessionId: string;
  url: string;
  headers: Record<string, string>;
}

export interface TenantActionRateLimitInput {
  tenantId: string;
  workspaceId: string;
  actionType: string;
  limitPerWindow: number;
  windowMs?: number;
}

export interface TenantActionRateLimitDecision {
  allowed: boolean;
  remainingInWindow: number;
  reason: string;
  limitPerWindow: number;
  windowMs: number;
}

export interface ComposioConnectionRequestLike {
  id: string;
  status: string;
  redirectUrl?: string | null;
}

export interface ComposioConnectedAccountLike {
  id: string;
  status: string;
  toolkit?: {
    slug?: string;
  };
  authConfig?: {
    id?: string;
  };
  createdAt?: string;
  updatedAt?: string;
}

export interface ComposioExecuteResponseLike {
  data: Record<string, unknown>;
  error: string | null;
  successful: boolean;
  logId?: string;
}

export interface ComposioToolkitsListLike {
  items?: Array<{
    slug?: string;
    name?: string;
    authSchemes?: string[];
    composioManagedAuthSchemes?: string[];
    meta?: {
      description?: string;
      logo?: string;
      categories?: Array<{ slug?: string; name?: string }>;
      toolsCount?: number;
      triggersCount?: number;
    };
  }>;
}

export interface ComposioMcpSessionLike {
  sessionId: string;
  mcp: {
    url: string;
    headers?: Record<string, string>;
  };
}

export interface ComposioSdkClient {
  tools: {
    get(userId: string, filters: { toolkits: string[] }): Promise<unknown>;
    execute(
      slug: string,
      body: {
        userId: string;
        arguments: Record<string, unknown>;
        connectedAccountId?: string;
        version?: string;
        dangerouslySkipVersionCheck?: boolean;
      }
    ): Promise<ComposioExecuteResponseLike>;
  };
  toolkits: {
    get(
      query?:
        | string
        | {
            search?: string;
            limit?: number;
            cursor?: string;
          }
    ): Promise<ComposioToolkitsListLike | unknown>;
    authorize(
      userId: string,
      toolkitSlug: string,
      authConfigId?: string
    ): Promise<ComposioConnectionRequestLike>;
  };
  connectedAccounts: {
    list(query?: {
      userIds?: string[];
      toolkitSlugs?: string[];
      statuses?: string[];
      limit?: number;
      cursor?: string;
    }): Promise<{ items: ComposioConnectedAccountLike[] }>;
    get(connectionId: string): Promise<ComposioConnectedAccountLike>;
    delete(connectionId: string): Promise<unknown>;
    link(
      userId: string,
      authConfigId: string,
      options?: {
        callbackUrl?: string;
      }
    ): Promise<ComposioConnectionRequestLike>;
  };
  create(
    userId: string,
    config?: {
      toolkits?: string[];
      manageConnections?: boolean;
      waitForConnections?: boolean;
    }
  ): Promise<ComposioMcpSessionLike>;
}
