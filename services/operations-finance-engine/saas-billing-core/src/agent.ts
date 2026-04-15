export type AgentState = 'idle' | 'running' | 'blocked';

export interface AgentDefinition {
  id: string;
  domain: string;
  autonomyLevel: 1 | 2 | 3 | 4;
  state: AgentState;
}

export function buildAgent(): AgentDefinition {
  return {
    id: 'saas-billing-core',
    domain: 'operations-finance-engine',
    autonomyLevel: 2,
    state: 'idle'
  };
}
