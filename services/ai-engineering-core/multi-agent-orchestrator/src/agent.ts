export type AgentState = 'idle' | 'running' | 'blocked';

export interface AgentDefinition {
  id: string;
  domain: string;
  autonomyLevel: 1 | 2 | 3 | 4;
  state: AgentState;
}

export function buildAgent(): AgentDefinition {
  return {
    id: 'multi-agent-orchestrator',
    domain: 'ai-engineering-core',
    autonomyLevel: 4,
    state: 'idle'
  };
}