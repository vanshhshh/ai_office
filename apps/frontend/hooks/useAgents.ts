'use client';

import { useMemo } from 'react';
import type { AgentGroup, AgentSummary } from '../lib/models';
import { useAgentStore } from '../store/agentStore';

export function useAgents(group?: AgentGroup): AgentSummary[] {
  const agents = useAgentStore((state) => state.agents);
  return useMemo(() => {
    if (!group) {
      return agents;
    }

    return agents.filter((agent) => agent.group === group);
  }, [agents, group]);
}

export function useTenantAgents(
  tenantId: string,
  workspaceId?: string
): AgentSummary[] {
  const agents = useAgentStore((state) => state.agents);
  return useMemo(
    () =>
      agents.filter((agent) => {
        if (agent.tenantId !== tenantId) {
          return false;
        }

        if (workspaceId && agent.workspaceId !== workspaceId) {
          return false;
        }

        return true;
      }),
    [agents, tenantId, workspaceId]
  );
}

export function useSelectedAgent(): AgentSummary | undefined {
  const selectedAgentId = useAgentStore((state) => state.selectedAgentId);
  const agents = useAgentStore((state) => state.agents);

  return useMemo(() => {
    if (!selectedAgentId) {
      return undefined;
    }

    return agents.find((agent) => agent.id === selectedAgentId);
  }, [agents, selectedAgentId]);
}

export function selectAgent(agentId?: string): void {
  useAgentStore.getState().selectAgent(agentId);
}

export function subscribeAgents(
  listener: (agents: AgentSummary[]) => void
): () => void {
  listener(useAgentStore.getState().agents);
  return useAgentStore.subscribe((state) => {
    listener(state.agents);
  });
}