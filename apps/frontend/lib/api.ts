import { loadFrontendSettings } from './settings';
import type {
  AgentSummary,
  AutonomyControlSummary,
  BillingPortalSession,
  DashboardSummary,
  FallbackSloSnapshot,
  IntegrationCardState,
  IntegrationConnection,
  IntegrationOverviewItem,
  IntegrationToolkit,
  WorkspaceUsageSnapshot
} from './models';

export interface TenantScope {
  tenantId: string;
  workspaceId: string;
}

type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };

interface ApiClientOptions {
  baseUrl: string;
  timeoutMs: number;
  retries: number;
  headers?: Record<string, string>;
}

const runtimeSettings = loadFrontendSettings();
const DEFAULT_OPTIONS: ApiClientOptions = {
  baseUrl: runtimeSettings.apiBaseUrl,
  timeoutMs: 8_000,
  retries: 2,
  headers: {}
};

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`API request timed out after ${timeoutMs}ms`));
    }, timeoutMs);

    promise
      .then((value) => {
        clearTimeout(timer);
        resolve(value);
      })
      .catch((error) => {
        clearTimeout(timer);
        reject(error);
      });
  });
}

function toBody(body?: JsonValue): string | undefined {
  if (body === undefined) {
    return undefined;
  }

  return JSON.stringify(body);
}

export class ApiClient {
  constructor(private readonly options: Partial<ApiClientOptions> = {}) {}

  private resolveConfig(): ApiClientOptions {
    const config: ApiClientOptions = {
      ...DEFAULT_OPTIONS,
      ...this.options,
      headers: {
        ...(DEFAULT_OPTIONS.headers ?? {}),
        ...(this.options.headers ?? {})
      }
    };

    if (!config.baseUrl || config.baseUrl.trim().length === 0) {
      throw new Error('NEXT_PUBLIC_API_BASE_URL is required for live API calls');
    }

    return config;
  }

  private async request<T>(method: 'GET' | 'POST' | 'DELETE', path: string, body?: JsonValue): Promise<T> {
    const config = this.resolveConfig();
    const url = `${config.baseUrl}${path}`;
    let attempt = 0;
    let lastError: unknown;

    while (attempt <= config.retries) {
      attempt += 1;
      try {
        const response = await withTimeout(
          fetch(url, {
            method,
            headers: {
              ...(body ? { 'content-type': 'application/json' } : {}),
              ...(config.headers ?? {})
            },
            body: toBody(body),
            credentials: 'include',
            cache: 'no-store'
          }),
          config.timeoutMs
        );

        if (!response.ok) {
          const maybeJson = await response
            .json()
            .catch(() => ({ message: `${method} ${path} failed with status ${response.status}` }));
          const message =
            typeof maybeJson?.message === 'string'
              ? maybeJson.message
              : `${method} ${path} failed with status ${response.status}`;
          throw new Error(message);
        }

        return (await response.json()) as T;
      } catch (error) {
        lastError = error;
      }
    }

    throw lastError instanceof Error ? lastError : new Error(`${method} ${path} failed`);
  }

  async get<T>(path: string): Promise<T> {
    return this.request<T>('GET', path);
  }

  async post<T>(path: string, body: JsonValue): Promise<T> {
    return this.request<T>('POST', path, body);
  }

  async delete<T>(path: string, body?: JsonValue): Promise<T> {
    return this.request<T>('DELETE', path, body);
  }
}

export function createApiClient(input?: {
  headers?: Record<string, string>;
}): ApiClient {
  return new ApiClient({
    headers: input?.headers
  });
}

export async function apiGet<T>(path: string, options?: { headers?: Record<string, string> }): Promise<T> {
  const client = createApiClient({ headers: options?.headers });
  return client.get<T>(path);
}

export async function apiPost<T>(
  path: string,
  body: JsonValue,
  options?: { headers?: Record<string, string> }
): Promise<T> {
  const client = createApiClient({ headers: options?.headers });
  return client.post<T>(path, body);
}

export async function apiDelete<T>(
  path: string,
  body?: JsonValue,
  options?: { headers?: Record<string, string> }
): Promise<T> {
  const client = createApiClient({ headers: options?.headers });
  return client.delete<T>(path, body);
}

export async function fetchDashboard(scope: TenantScope): Promise<DashboardSummary> {
  return apiGet<DashboardSummary>(
    `/v1/dashboard?tenantId=${encodeURIComponent(scope.tenantId)}&workspaceId=${encodeURIComponent(scope.workspaceId)}`
  );
}

export async function fetchAgents(scope: TenantScope): Promise<{ items: AgentSummary[] }> {
  return apiGet<{ items: AgentSummary[] }>(
    `/v1/agents?tenantId=${encodeURIComponent(scope.tenantId)}&workspaceId=${encodeURIComponent(scope.workspaceId)}`
  );
}

export async function fetchAutonomy(scope: TenantScope): Promise<AutonomyControlSummary> {
  return apiGet<AutonomyControlSummary>(
    `/v1/autonomy?tenantId=${encodeURIComponent(scope.tenantId)}&workspaceId=${encodeURIComponent(scope.workspaceId)}`
  );
}

export async function fetchIntegrationOverview(scope: TenantScope): Promise<{ items: IntegrationOverviewItem[] }> {
  return apiGet<{ items: IntegrationOverviewItem[] }>(
    `/v1/integrations/overview?tenantId=${encodeURIComponent(scope.tenantId)}&workspaceId=${encodeURIComponent(scope.workspaceId)}`
  );
}

export async function fetchFallbackSlo(scope: TenantScope): Promise<FallbackSloSnapshot> {
  return apiGet<FallbackSloSnapshot>(
    `/v1/integrations/fallback-slo?tenantId=${encodeURIComponent(scope.tenantId)}&workspaceId=${encodeURIComponent(scope.workspaceId)}`
  );
}

export async function fetchWorkspaceUsage(scope: TenantScope): Promise<WorkspaceUsageSnapshot> {
  return apiGet<WorkspaceUsageSnapshot>(
    `/v1/billing/usage?tenantId=${encodeURIComponent(scope.tenantId)}&workspaceId=${encodeURIComponent(scope.workspaceId)}`
  );
}

export async function createBillingPortalSession(scope: TenantScope): Promise<BillingPortalSession> {
  return apiPost<BillingPortalSession>('/v1/billing/portal-session', scope as unknown as JsonValue);
}

export function buildIntegrationCards(
  toolkits: IntegrationToolkit[],
  connections: IntegrationConnection[]
): IntegrationCardState[] {
  return toolkits.map((toolkit) => {
    const connected = connections.find(
      (connection) =>
        connection.toolkitSlug === toolkit.slug &&
        (connection.status === 'ACTIVE' || connection.status === 'INITIATED')
    );
    return {
      ...toolkit,
      connected: Boolean(connected),
      status: connected?.status,
      connectionId: connected?.connectionId
    };
  });
}
