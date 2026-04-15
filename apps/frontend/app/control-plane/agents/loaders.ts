import type { AgentGroup, AgentSummary } from '../../../lib/models';
import { createServerApiClient } from '../../../lib/server-api';
import { getTenantScope } from '../../../lib/tenant-scope';

export async function loadAgentsForGroup(group?: AgentGroup): Promise<AgentSummary[]> {
  const scope = await getTenantScope();
  const api = await createServerApiClient();
  const response = await api.get<{ items: AgentSummary[] }>(
    `/v1/agents?tenantId=${encodeURIComponent(scope.tenantId)}&workspaceId=${encodeURIComponent(scope.workspaceId)}`
  );

  if (!group) {
    return response.items;
  }

  return response.items.filter((agent) => agent.group === group);
}