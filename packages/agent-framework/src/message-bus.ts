export interface MessageScope {
  tenantId: string;
  workspaceId: string;
  agentId?: string;
}

export interface AgentMessage<TPayload = Record<string, unknown>> {
  id: string;
  topic: string;
  from: string;
  to?: string;
  payload: TPayload;
  scope: MessageScope;
  timestamp: string;
}

export type MessageHandler = (message: AgentMessage) => void | Promise<void>;

interface Subscription {
  handler: MessageHandler;
  scope?: MessageScope;
}

const DEFAULT_SCOPE: MessageScope = {
  tenantId: 'public',
  workspaceId: 'default'
};

function normalizeScope(scope?: Partial<MessageScope>): MessageScope {
  return {
    tenantId: scope?.tenantId ?? DEFAULT_SCOPE.tenantId,
    workspaceId: scope?.workspaceId ?? DEFAULT_SCOPE.workspaceId,
    agentId: scope?.agentId
  };
}

function matchesScope(filter: MessageScope | undefined, scope: MessageScope): boolean {
  if (!filter) {
    return true;
  }

  if (filter.tenantId !== scope.tenantId) {
    return false;
  }

  if (filter.workspaceId !== scope.workspaceId) {
    return false;
  }

  if (filter.agentId && filter.agentId !== scope.agentId) {
    return false;
  }

  return true;
}

export class InMemoryMessageBus {
  private readonly handlers = new Map<string, Subscription[]>();
  private readonly history: AgentMessage[] = [];

  subscribe(topic: string, handler: MessageHandler, scope?: Partial<MessageScope>): () => void {
    const existing = this.handlers.get(topic) ?? [];
    existing.push({
      handler,
      scope: scope ? normalizeScope(scope) : undefined
    });
    this.handlers.set(topic, existing);

    return () => {
      const current = this.handlers.get(topic) ?? [];
      this.handlers.set(
        topic,
        current.filter((registered) => registered.handler !== handler)
      );
    };
  }

  subscribeScoped(scope: MessageScope, topic: string, handler: MessageHandler): () => void {
    return this.subscribe(topic, handler, scope);
  }

  async publish<TPayload = Record<string, unknown>>(
    message: Omit<AgentMessage<TPayload>, 'id' | 'timestamp' | 'scope'> & {
      scope?: Partial<MessageScope>;
    }
  ): Promise<AgentMessage<TPayload>> {
    const scope = normalizeScope(message.scope);
    const fullMessage: AgentMessage<TPayload> = {
      ...message,
      scope,
      id: `${message.topic}:${Date.now()}:${Math.random().toString(16).slice(2, 10)}`,
      timestamp: new Date().toISOString()
    };

    this.history.push(fullMessage as AgentMessage);
    const subscribers = this.handlers.get(fullMessage.topic) ?? [];

    for (const subscriber of subscribers) {
      if (!matchesScope(subscriber.scope, fullMessage.scope)) {
        continue;
      }

      await subscriber.handler(fullMessage as AgentMessage);
    }

    return fullMessage;
  }

  publishScoped<TPayload = Record<string, unknown>>(
    scope: MessageScope,
    message: Omit<AgentMessage<TPayload>, 'id' | 'timestamp' | 'scope'>
  ): Promise<AgentMessage<TPayload>> {
    return this.publish({
      ...message,
      scope
    });
  }

  getHistory(topic?: string, scope?: Partial<MessageScope>): AgentMessage[] {
    const normalizedScope = scope ? normalizeScope(scope) : undefined;
    return this.history.filter((message) => {
      if (topic && message.topic !== topic) {
        return false;
      }

      if (!normalizedScope) {
        return true;
      }

      return matchesScope(normalizedScope, message.scope);
    });
  }

  getHistoryByTenant(tenantId: string): AgentMessage[] {
    return this.history.filter((message) => message.scope.tenantId === tenantId);
  }

  clearHistory(): void {
    this.history.length = 0;
  }
}

export const messageBus = new InMemoryMessageBus();
