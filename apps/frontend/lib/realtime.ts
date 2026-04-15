export interface SocketEvent<TPayload = unknown> {
  topic: string;
  payload: TPayload;
  timestamp: string;
}

export type SocketHandler<TPayload = unknown> = (
  event: SocketEvent<TPayload>
) => void;

interface RealtimeSubscription {
  unsubscribe: () => void;
}

interface RealtimeClientOptions {
  websocketUrl: string;
  sseUrl?: string;
  authToken?: string;
  maxReconnectAttempts?: number;
}

function baseOrigin(): string {
  if (typeof window === 'undefined') {
    return 'http://localhost';
  }

  return window.location.origin;
}

export class RealtimeClient {
  private readonly socketUrl: string;
  private readonly sseUrl?: string;
  private readonly authToken?: string;
  private readonly maxReconnectAttempts: number;
  private socket?: WebSocket;
  private sse?: EventSource;
  private reconnectAttempt = 0;
  private reconnectTimer?: ReturnType<typeof setTimeout>;
  private closed = false;
  private readonly subscriptions = new Map<string, Set<SocketHandler>>();

  constructor(options: RealtimeClientOptions) {
    this.socketUrl = options.websocketUrl;
    this.sseUrl = options.sseUrl;
    this.authToken = options.authToken;
    this.maxReconnectAttempts = options.maxReconnectAttempts ?? 8;
    this.connect();
  }

  subscribe<TPayload = unknown>(
    topic: string,
    handler: SocketHandler<TPayload>
  ): RealtimeSubscription {
    const handlers = this.subscriptions.get(topic) ?? new Set<SocketHandler>();
    handlers.add(handler as SocketHandler);
    this.subscriptions.set(topic, handlers);

    return {
      unsubscribe: () => {
        const existing = this.subscriptions.get(topic);
        if (!existing) {
          return;
        }

        existing.delete(handler as SocketHandler);
        if (existing.size === 0) {
          this.subscriptions.delete(topic);
        }
      }
    };
  }

  emit<TPayload = unknown>(topic: string, payload: TPayload): void {
    if (!this.socket || this.socket.readyState !== 1) {
      throw new Error('Realtime WebSocket is not connected');
    }

    this.socket.send(
      JSON.stringify({
        topic,
        payload,
        timestamp: new Date().toISOString()
      })
    );
  }

  disconnect(): void {
    this.closed = true;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = undefined;
    }

    this.socket?.close();
    this.sse?.close();
    this.socket = undefined;
    this.sse = undefined;
  }

  private connect(): void {
    if (this.closed) {
      return;
    }

    if (typeof WebSocket === 'undefined') {
      this.bindSseOrFail();
      return;
    }

    const wsUrl = new URL(this.socketUrl, baseOrigin());
    if (this.authToken) {
      wsUrl.searchParams.set('token', this.authToken);
    }

    this.socket = new WebSocket(wsUrl.toString());
    this.socket.onopen = () => {
      this.reconnectAttempt = 0;
    };

    this.socket.onmessage = (message) => {
      const parsed = this.parsePayload(message.data);
      if (!parsed) {
        return;
      }

      this.dispatch(parsed.topic, parsed.payload, parsed.timestamp);
    };

    this.socket.onerror = () => {
      this.scheduleReconnect();
    };

    this.socket.onclose = () => {
      this.scheduleReconnect();
    };
  }

  private bindSseOrFail(): void {
    if (!this.sseUrl || typeof EventSource === 'undefined') {
      throw new Error('Realtime transport unavailable: configure WebSocket or SSE');
    }

    const url = new URL(this.sseUrl, baseOrigin());
    if (this.authToken) {
      url.searchParams.set('token', this.authToken);
    }

    this.sse = new EventSource(url.toString(), { withCredentials: true });
    this.sse.onmessage = (event) => {
      const parsed = this.parsePayload(event.data);
      if (!parsed) {
        return;
      }

      this.dispatch(parsed.topic, parsed.payload, parsed.timestamp);
    };

    this.sse.onerror = () => {
      this.scheduleReconnect();
    };
  }

  private parsePayload(
    raw: unknown
  ): { topic: string; payload: unknown; timestamp: string } | undefined {
    if (typeof raw !== 'string') {
      return undefined;
    }

    try {
      const parsed = JSON.parse(raw) as {
        topic?: string;
        payload?: unknown;
        timestamp?: string;
      };

      if (typeof parsed.topic !== 'string') {
        return undefined;
      }

      return {
        topic: parsed.topic,
        payload: parsed.payload,
        timestamp: typeof parsed.timestamp === 'string' ? parsed.timestamp : new Date().toISOString()
      };
    } catch {
      return undefined;
    }
  }

  private dispatch(topic: string, payload: unknown, timestamp: string): void {
    const handlers = this.subscriptions.get(topic);
    if (!handlers || handlers.size === 0) {
      return;
    }

    for (const handler of handlers) {
      handler({
        topic,
        payload,
        timestamp
      });
    }
  }

  private scheduleReconnect(): void {
    if (this.closed) {
      return;
    }

    if (this.reconnectAttempt >= this.maxReconnectAttempts) {
      return;
    }

    this.reconnectAttempt += 1;
    const backoffMs = Math.min(20_000, 500 * 2 ** this.reconnectAttempt);
    this.reconnectTimer = setTimeout(() => {
      this.connect();
    }, backoffMs);
  }
}

export function connectWebsocket(
  url: string,
  options?: { sseUrl?: string; authToken?: string }
): RealtimeClient {
  return new RealtimeClient({
    websocketUrl: url,
    sseUrl: options?.sseUrl,
    authToken: options?.authToken
  });
}

export function clearWebsocketState(): void {
  // no-op: legacy local transport has been removed for production mode
}
