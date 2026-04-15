export type AgentEventType =
  | 'task_received'
  | 'goal_checked'
  | 'budget_checked'
  | 'policy_checked'
  | 'task_executed'
  | 'task_blocked'
  | 'kpi_recorded'
  | 'orchestrator_reported';

export interface AgentEvent {
  type: AgentEventType;
  agentId: string;
  objectiveId?: string;
  data: Record<string, unknown>;
  timestamp: string;
}

export class EventStore {
  private readonly events: AgentEvent[] = [];

  append(event: Omit<AgentEvent, 'timestamp'>): AgentEvent {
    const fullEvent: AgentEvent = {
      ...event,
      timestamp: new Date().toISOString()
    };

    this.events.push(fullEvent);
    return fullEvent;
  }

  list(): AgentEvent[] {
    return [...this.events];
  }

  listByAgent(agentId: string): AgentEvent[] {
    return this.events.filter((event) => event.agentId === agentId);
  }

  listByObjective(objectiveId: string): AgentEvent[] {
    return this.events.filter((event) => event.objectiveId === objectiveId);
  }

  clear(): void {
    this.events.length = 0;
  }
}

export const eventStore = new EventStore();