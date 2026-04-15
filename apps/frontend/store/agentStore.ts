'use client';

import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';
import { fetchAgents, type TenantScope } from '../lib/api';
import type { AgentSummary } from '../lib/models';

interface AgentStoreState {
  selectedAgentId?: string;
  agents: AgentSummary[];
  isLoading: boolean;
  error?: string;
  lastSyncedAt?: string;
  load: (scope: TenantScope) => Promise<void>;
  selectAgent: (agentId?: string) => void;
  upsertAgent: (agent: AgentSummary) => void;
}

export const useAgentStore = create<AgentStoreState>()(
  devtools(
    persist(
      (set, get) => ({
        selectedAgentId: undefined,
        agents: [],
        isLoading: false,
        error: undefined,
        lastSyncedAt: undefined,
        load: async (scope) => {
          set({ isLoading: true, error: undefined });
          try {
            const response = await fetchAgents(scope);
            set({
              agents: response.items,
              isLoading: false,
              lastSyncedAt: new Date().toISOString()
            });
          } catch (error) {
            set({
              isLoading: false,
              error: error instanceof Error ? error.message : 'Unable to load agents'
            });
          }
        },
        selectAgent: (agentId) => {
          set({ selectedAgentId: agentId });
        },
        upsertAgent: (agent) => {
          const index = get().agents.findIndex((item) => item.id === agent.id);
          if (index === -1) {
            set((state) => ({ agents: [...state.agents, agent] }));
            return;
          }

          set((state) => {
            const agents = [...state.agents];
            agents[index] = agent;
            return { agents };
          });
        }
      }),
      {
        name: 'ao-agent-store',
        partialize: (state) => ({
          selectedAgentId: state.selectedAgentId,
          agents: state.agents,
          lastSyncedAt: state.lastSyncedAt
        })
      }
    ),
    {
      name: 'AgentStore'
    }
  )
);

export const agentStore = {
  getState: useAgentStore.getState,
  subscribe: useAgentStore.subscribe,
  listAgents: (): AgentSummary[] => useAgentStore.getState().agents,
  selectAgent: (agentId: string): void => useAgentStore.getState().selectAgent(agentId),
  load: async (scope: TenantScope): Promise<void> => useAgentStore.getState().load(scope)
};
