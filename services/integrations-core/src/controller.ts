import { authenticateRequest } from '../../../packages/gateway-middleware/src/auth';
import {
  connectedAppsOverview,
  connectedToolkitSlugs,
  disconnect,
  exportMcp,
  fallbackComplianceSloMonitoring,
  handleCallback,
  initiateConnect,
  jobQueueMonitoring as listJobQueueMonitoring,
  observabilitySloMonitoring,
  listAvailableToolkits,
  listConnections,
  listCustomApiKeys,
  reconnectConnection,
  revokeCustomApiKey,
  setIntegrationsPersistenceAdapter,
  upsertCustomApiKey
} from './service';

type HeaderMap = Record<string, string | undefined>;

interface Scope {
  tenantId: string;
  workspaceId: string;
}

function authSecret(): string {
  const secret = process.env.GATEWAY_AUTH_SECRET?.trim();
  if (!secret) {
    throw new Error('GATEWAY_AUTH_SECRET is required for integrations auth validation');
  }

  return secret;
}

function resolveScope(input: {
  headers?: HeaderMap;
  tenantId?: string;
  workspaceId?: string;
}): Scope {
  if (input.tenantId && input.workspaceId) {
    return {
      tenantId: input.tenantId,
      workspaceId: input.workspaceId
    };
  }

  const headers = input.headers ?? {};
  const tenantFromHeader = headers['x-tenant-id'];
  const workspaceFromHeader = headers['x-workspace-id'];
  if (tenantFromHeader && workspaceFromHeader) {
    return {
      tenantId: tenantFromHeader,
      workspaceId: workspaceFromHeader
    };
  }

  const auth = authenticateRequest(headers, authSecret());
  if (auth.allowed && auth.context) {
    return {
      tenantId: auth.context.claims.tenantId,
      workspaceId: auth.context.claims.workspaceId
    };
  }

  throw new Error('Unable to resolve tenant scope from auth middleware context');
}

export const integrationsCoreController = {
  listAvailableToolkits,
  setIntegrationsPersistenceAdapter,
  connectedToolkitSlugs,

  async initiateConnect(input: {
    headers?: HeaderMap;
    tenantId?: string;
    workspaceId?: string;
    toolkitSlug: string;
    callbackUrl?: string;
    authConfigId?: string;
    scopes?: string[];
  }) {
    const scope = resolveScope(input);
    return initiateConnect({
      tenantId: scope.tenantId,
      workspaceId: scope.workspaceId,
      toolkitSlug: input.toolkitSlug,
      callbackUrl: input.callbackUrl,
      authConfigId: input.authConfigId,
      scopes: input.scopes
    });
  },

  async callback(input: {
    headers?: HeaderMap;
    tenantId?: string;
    workspaceId?: string;
    connectionId: string;
    toolkitSlug?: string;
    status?: string;
  }) {
    const scope = resolveScope(input);
    return handleCallback({
      tenantId: scope.tenantId,
      workspaceId: scope.workspaceId,
      connectionId: input.connectionId,
      toolkitSlug: input.toolkitSlug,
      status: input.status
    });
  },

  async myConnections(input: {
    headers?: HeaderMap;
    tenantId?: string;
    workspaceId?: string;
  }) {
    const scope = resolveScope(input);
    return listConnections(scope);
  },

  async overview(input: {
    headers?: HeaderMap;
    tenantId?: string;
    workspaceId?: string;
  }) {
    const scope = resolveScope(input);
    return connectedAppsOverview(scope);
  },

  async disconnect(input: {
    headers?: HeaderMap;
    tenantId?: string;
    workspaceId?: string;
    connectionId: string;
  }) {
    const scope = resolveScope(input);
    return disconnect({
      tenantId: scope.tenantId,
      workspaceId: scope.workspaceId,
      connectionId: input.connectionId
    });
  },

  async reconnect(input: {
    headers?: HeaderMap;
    tenantId?: string;
    workspaceId?: string;
    toolkitSlug?: string;
    connectionId?: string;
    callbackUrl?: string;
    authConfigId?: string;
    scopes?: string[];
  }) {
    const scope = resolveScope(input);
    return reconnectConnection({
      tenantId: scope.tenantId,
      workspaceId: scope.workspaceId,
      toolkitSlug: input.toolkitSlug,
      connectionId: input.connectionId,
      callbackUrl: input.callbackUrl,
      authConfigId: input.authConfigId,
      scopes: input.scopes
    });
  },

  async upsertCustomApiKey(input: {
    headers?: HeaderMap;
    tenantId?: string;
    workspaceId?: string;
    integrationSlug: string;
    label: string;
    apiKey: string;
  }) {
    const scope = resolveScope(input);
    return upsertCustomApiKey({
      tenantId: scope.tenantId,
      workspaceId: scope.workspaceId,
      integrationSlug: input.integrationSlug,
      label: input.label,
      apiKey: input.apiKey
    });
  },

  async listCustomApiKeys(input: {
    headers?: HeaderMap;
    tenantId?: string;
    workspaceId?: string;
  }) {
    const scope = resolveScope(input);
    return listCustomApiKeys(scope);
  },

  async revokeCustomApiKey(input: {
    headers?: HeaderMap;
    tenantId?: string;
    workspaceId?: string;
    integrationSlug: string;
  }) {
    const scope = resolveScope(input);
    return revokeCustomApiKey({
      tenantId: scope.tenantId,
      workspaceId: scope.workspaceId,
      integrationSlug: input.integrationSlug
    });
  },

  async exportMcp(input: {
    headers?: HeaderMap;
    tenantId?: string;
    workspaceId?: string;
    toolkits: string[];
  }) {
    const scope = resolveScope(input);
    return exportMcp({
      tenantId: scope.tenantId,
      workspaceId: scope.workspaceId,
      toolkits: input.toolkits
    });
  },

  async jobQueueMonitoring(input: {
    headers?: HeaderMap;
    tenantId?: string;
    workspaceId?: string;
  }) {
    const scope = resolveScope(input);
    return listJobQueueMonitoring(scope);
  },

  async observabilitySlo(input: {
    headers?: HeaderMap;
    tenantId?: string;
    workspaceId?: string;
  }) {
    const scope = resolveScope(input);
    return observabilitySloMonitoring(scope);
  },

  async fallbackComplianceSlo(input: {
    headers?: HeaderMap;
    tenantId?: string;
    workspaceId?: string;
  }) {
    const scope = resolveScope(input);
    return fallbackComplianceSloMonitoring(scope);
  }
};
