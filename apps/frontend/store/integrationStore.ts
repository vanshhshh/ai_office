'use client';

import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';
import { ApiClient, buildIntegrationCards } from '../lib/api';
import type {
  IntegrationCardState,
  IntegrationConnection,
  IntegrationCustomApiKey,
  IntegrationOverviewItem,
  IntegrationToolkit
} from '../lib/models';

export interface IntegrationStoreState {
  tenantId: string;
  workspaceId: string;
  toolkits: IntegrationToolkit[];
  connections: IntegrationConnection[];
  overview: IntegrationOverviewItem[];
  customApiKeys: IntegrationCustomApiKey[];
  cards: IntegrationCardState[];
  isLoading: boolean;
  error?: string;
  lastSyncedAt?: string;
  load: (tenantId: string, workspaceId: string) => Promise<void>;
  setScope: (tenantId: string, workspaceId: string) => void;
  initiateConnect: (toolkitSlug: string) => Promise<IntegrationConnection>;
  callback: (connectionId: string, status?: 'success' | 'failed') => Promise<void>;
  disconnect: (connectionId: string) => Promise<void>;
  reconnect: (input: { toolkitSlug?: string; connectionId?: string }) => Promise<IntegrationConnection>;
  upsertCustomApiKey: (input: {
    integrationSlug: string;
    label: string;
    apiKey: string;
  }) => Promise<IntegrationCustomApiKey>;
  revokeCustomApiKey: (integrationSlug: string) => Promise<void>;
  exportMcp: (toolkits: string[]) => Promise<{
    url: string;
    sessionId: string;
    headers: Record<string, string>;
  }>;
}

const api = new ApiClient();

function requiredScope(state: Pick<IntegrationStoreState, 'tenantId' | 'workspaceId'>): {
  tenantId: string;
  workspaceId: string;
} {
  if (!state.tenantId || !state.workspaceId) {
    throw new Error('Tenant scope is required before integration actions can run');
  }

  return {
    tenantId: state.tenantId,
    workspaceId: state.workspaceId
  };
}

function titleCaseFromSlug(value: string): string {
  return value
    .split(/[_-]+/)
    .filter((item) => item.length > 0)
    .map((item) => item[0]?.toUpperCase() + item.slice(1))
    .join(' ');
}

function fallbackToolkitsFromConnections(
  connections: IntegrationConnection[]
): IntegrationToolkit[] {
  const seen = new Set<string>();
  const items: IntegrationToolkit[] = [];
  for (const connection of connections) {
    const slug = connection.toolkitSlug.trim();
    if (!slug || seen.has(slug)) {
      continue;
    }
    seen.add(slug);
    items.push({
      slug,
      name: titleCaseFromSlug(slug),
      categories: [],
      authSchemes: []
    });
  }

  return items;
}

async function refreshForScope(state: IntegrationStoreState): Promise<Partial<IntegrationStoreState>> {
  const [toolkitsResult, connectionsResult, customApiKeysResult, overviewResult] =
    await Promise.allSettled([
      api.get<{ items: IntegrationToolkit[] }>(
        '/v1/integrations/available-toolkits'
      ),
      api.get<{ items: IntegrationConnection[] }>(
        `/v1/integrations/my-connections?tenantId=${encodeURIComponent(state.tenantId)}&workspaceId=${encodeURIComponent(state.workspaceId)}`
      ),
      api.get<{ items: IntegrationCustomApiKey[] }>(
        `/v1/integrations/custom-api-keys?tenantId=${encodeURIComponent(state.tenantId)}&workspaceId=${encodeURIComponent(state.workspaceId)}`
      ),
      api.get<{ items: IntegrationOverviewItem[] }>(
        `/v1/integrations/overview?tenantId=${encodeURIComponent(state.tenantId)}&workspaceId=${encodeURIComponent(state.workspaceId)}`
      )
    ]);

  const connections =
    connectionsResult.status === 'fulfilled'
      ? connectionsResult.value.items
      : [];
  const discoveredToolkits =
    toolkitsResult.status === 'fulfilled'
      ? toolkitsResult.value.items
      : [];
  const fallbackToolkits =
    discoveredToolkits.length > 0
      ? discoveredToolkits
      : fallbackToolkitsFromConnections(connections);

  const errors = [
    toolkitsResult.status === 'rejected' ? toolkitsResult.reason : undefined,
    connectionsResult.status === 'rejected' ? connectionsResult.reason : undefined,
    customApiKeysResult.status === 'rejected' ? customApiKeysResult.reason : undefined,
    overviewResult.status === 'rejected' ? overviewResult.reason : undefined
  ]
    .map((value) => (value instanceof Error ? value.message : undefined))
    .filter((value): value is string => Boolean(value));

  return {
    toolkits: fallbackToolkits,
    connections,
    overview:
      overviewResult.status === 'fulfilled'
        ? overviewResult.value.items
        : [],
    customApiKeys:
      customApiKeysResult.status === 'fulfilled'
        ? customApiKeysResult.value.items
        : [],
    cards: buildIntegrationCards(fallbackToolkits, connections),
    lastSyncedAt: new Date().toISOString(),
    isLoading: false,
    error: errors.length > 0 ? errors[0] : undefined
  };
}

export const useIntegrationStore = create<IntegrationStoreState>()(
  devtools(
    persist(
      (set, get) => ({
        tenantId: '',
        workspaceId: '',
        toolkits: [],
        connections: [],
        overview: [],
        customApiKeys: [],
        cards: [],
        isLoading: false,
        error: undefined,
        lastSyncedAt: undefined,
        setScope: (tenantId, workspaceId) => {
          set({ tenantId, workspaceId });
        },
        load: async (tenantId, workspaceId) => {
          set({ tenantId, workspaceId, isLoading: true, error: undefined });
          try {
            const next = await refreshForScope({ ...get(), tenantId, workspaceId });
            set(next);
          } catch (error) {
            set({
              isLoading: false,
              error: error instanceof Error ? error.message : 'Failed to load integrations'
            });
          }
        },
        initiateConnect: async (toolkitSlug) => {
          const state = get();
          const scope = requiredScope(state);
          const initiated = await api.post<IntegrationConnection>(
            '/v1/integrations/initiate-connect',
            {
              tenantId: scope.tenantId,
              workspaceId: scope.workspaceId,
              toolkitSlug
            }
          );
          const next = await refreshForScope(get());
          set(next);
          return initiated;
        },
        callback: async (connectionId, status = 'success') => {
          const state = get();
          const scope = requiredScope(state);
          await api.get<IntegrationConnection>(
            `/v1/integrations/callback?tenantId=${encodeURIComponent(scope.tenantId)}&workspaceId=${encodeURIComponent(scope.workspaceId)}&connectionId=${encodeURIComponent(connectionId)}&status=${status}`
          );
          const next = await refreshForScope(get());
          set(next);
        },
        disconnect: async (connectionId) => {
          const state = get();
          const scope = requiredScope(state);
          await api.delete('/v1/integrations/disconnect', {
            tenantId: scope.tenantId,
            workspaceId: scope.workspaceId,
            connectionId
          });
          const next = await refreshForScope(get());
          set(next);
        },
        reconnect: async (input) => {
          const state = get();
          const scope = requiredScope(state);
          const payload: Record<string, string> = {
            tenantId: scope.tenantId,
            workspaceId: scope.workspaceId
          };
          if (input.toolkitSlug) {
            payload.toolkitSlug = input.toolkitSlug;
          }
          if (input.connectionId) {
            payload.connectionId = input.connectionId;
          }

          const initiated = await api.post<IntegrationConnection>(
            '/v1/integrations/reconnect',
            payload
          );
          const next = await refreshForScope(get());
          set(next);
          return initiated;
        },
        upsertCustomApiKey: async (input) => {
          const state = get();
          const scope = requiredScope(state);
          const record = await api.post<IntegrationCustomApiKey>(
            '/v1/integrations/custom-api-keys',
            {
              tenantId: scope.tenantId,
              workspaceId: scope.workspaceId,
              integrationSlug: input.integrationSlug,
              label: input.label,
              apiKey: input.apiKey
            }
          );
          const next = await refreshForScope(get());
          set(next);
          return record;
        },
        revokeCustomApiKey: async (integrationSlug) => {
          const state = get();
          const scope = requiredScope(state);
          await api.delete('/v1/integrations/custom-api-keys', {
            tenantId: scope.tenantId,
            workspaceId: scope.workspaceId,
            integrationSlug
          });
          const next = await refreshForScope(get());
          set(next);
        },
        exportMcp: async (toolkits) => {
          const state = get();
          const scope = requiredScope(state);
          return api.post('/v1/integrations/mcp-export', {
            tenantId: scope.tenantId,
            workspaceId: scope.workspaceId,
            toolkits
          });
        }
      }),
      {
        name: 'ao-integration-store',
        version: 2,
        migrate: (persistedState) => {
          if (!persistedState || typeof persistedState !== 'object') {
            return {
              tenantId: '',
              workspaceId: '',
              lastSyncedAt: undefined
            };
          }
          const value = persistedState as Partial<IntegrationStoreState>;
          return {
            tenantId: value.tenantId ?? '',
            workspaceId: value.workspaceId ?? '',
            lastSyncedAt: value.lastSyncedAt
          };
        },
        partialize: (state) => ({
          tenantId: state.tenantId,
          workspaceId: state.workspaceId,
          lastSyncedAt: state.lastSyncedAt
        })
      }
    ),
    { name: 'IntegrationStore' }
  )
);

export const integrationStore = {
  getState: useIntegrationStore.getState,
  subscribe: useIntegrationStore.subscribe,
  load: async (tenantId: string, workspaceId: string): Promise<void> =>
    useIntegrationStore.getState().load(tenantId, workspaceId),
  initiateConnect: async (toolkitSlug: string): Promise<IntegrationConnection> =>
    useIntegrationStore.getState().initiateConnect(toolkitSlug),
  callback: async (connectionId: string, status: 'success' | 'failed' = 'success'): Promise<void> =>
    useIntegrationStore.getState().callback(connectionId, status),
  disconnect: async (connectionId: string): Promise<void> =>
    useIntegrationStore.getState().disconnect(connectionId),
  reconnect: async (input: {
    toolkitSlug?: string;
    connectionId?: string;
  }): Promise<IntegrationConnection> => useIntegrationStore.getState().reconnect(input),
  upsertCustomApiKey: async (input: {
    integrationSlug: string;
    label: string;
    apiKey: string;
  }): Promise<IntegrationCustomApiKey> => useIntegrationStore.getState().upsertCustomApiKey(input),
  revokeCustomApiKey: async (integrationSlug: string): Promise<void> =>
    useIntegrationStore.getState().revokeCustomApiKey(integrationSlug),
  exportMcp: async (toolkits: string[]): Promise<{
    url: string;
    sessionId: string;
    headers: Record<string, string>;
  }> => useIntegrationStore.getState().exportMcp(toolkits)
};
