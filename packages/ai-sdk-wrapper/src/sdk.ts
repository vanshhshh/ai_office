export type ChatRole = 'system' | 'user' | 'assistant' | 'tool';

export interface ChatMessage {
  role: ChatRole;
  content: string;
}

export interface AICompletionRequest {
  model: string;
  messages: ChatMessage[];
  temperature?: number;
  maxTokens?: number;
  timeoutMs?: number;
  maxCostUnits?: number;
  metadata?: Record<string, unknown>;
}

export interface AICompletionResponse {
  provider: string;
  model: string;
  text: string;
  inputTokens: number;
  outputTokens: number;
  totalCostUnits: number;
  finishReason: 'stop' | 'length' | 'error';
  raw?: unknown;
}

export interface AIProvider {
  id: string;
  complete(request: AICompletionRequest): Promise<AICompletionResponse>;
}

export interface RetryPolicy {
  maxAttempts: number;
  initialBackoffMs: number;
  maxBackoffMs: number;
  jitterPct: number;
}

export interface BudgetWindowPolicy {
  windowKey: string;
  maxUnitsPerWindow: number;
}

export interface AISdkOptions {
  retryPolicy?: Partial<RetryPolicy>;
  defaultTimeoutMs?: number;
  budgetWindow?: BudgetWindowPolicy;
}

export interface AIInvocationRecord {
  provider: string;
  model: string;
  startedAt: string;
  endedAt: string;
  durationMs: number;
  attempts: number;
  costUnits: number;
  budgetWindowKey?: string;
}

const DEFAULT_RETRY_POLICY: RetryPolicy = {
  maxAttempts: 3,
  initialBackoffMs: 300,
  maxBackoffMs: 4_000,
  jitterPct: 0.15
};

const budgetWindowUsage = new Map<string, number>();

function nowIso(): string {
  return new Date().toISOString();
}

function normalizeError(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  if (typeof error === 'string') {
    return error;
  }

  return 'Unknown AI SDK error';
}

function resolveRetryPolicy(input?: Partial<RetryPolicy>): RetryPolicy {
  return {
    maxAttempts: Math.max(1, input?.maxAttempts ?? DEFAULT_RETRY_POLICY.maxAttempts),
    initialBackoffMs: Math.max(0, input?.initialBackoffMs ?? DEFAULT_RETRY_POLICY.initialBackoffMs),
    maxBackoffMs: Math.max(0, input?.maxBackoffMs ?? DEFAULT_RETRY_POLICY.maxBackoffMs),
    jitterPct: Math.max(0, input?.jitterPct ?? DEFAULT_RETRY_POLICY.jitterPct)
  };
}

function randomInRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function computeBackoff(policy: RetryPolicy, attempt: number): number {
  const exponential = policy.initialBackoffMs * Math.pow(2, Math.max(0, attempt - 1));
  const capped = Math.min(exponential, policy.maxBackoffMs);
  const jitter = capped * randomInRange(-policy.jitterPct, policy.jitterPct);
  return Math.max(0, Math.round(capped + jitter));
}

function delay(ms: number): Promise<void> {
  if (ms <= 0) {
    return Promise.resolve();
  }

  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  if (timeoutMs <= 0) {
    return promise;
  }

  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`Provider timed out after ${timeoutMs}ms`));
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

function validateRequest(request: AICompletionRequest): void {
  if (!request.model || request.model.trim().length === 0) {
    throw new Error('Model is required');
  }

  if (!Array.isArray(request.messages) || request.messages.length === 0) {
    throw new Error('At least one message is required');
  }

  for (const [index, message] of request.messages.entries()) {
    if (!message.content || message.content.trim().length === 0) {
      throw new Error(`Message at index ${index} has empty content`);
    }
  }

  if (typeof request.temperature === 'number' && (request.temperature < 0 || request.temperature > 2)) {
    throw new Error('Temperature must be between 0 and 2');
  }

  if (typeof request.maxTokens === 'number' && request.maxTokens <= 0) {
    throw new Error('maxTokens must be greater than 0');
  }
}

function reserveWindowBudget(window: BudgetWindowPolicy | undefined, requestedUnits: number): void {
  if (!window) {
    return;
  }

  const current = budgetWindowUsage.get(window.windowKey) ?? 0;
  if (current + requestedUnits > window.maxUnitsPerWindow) {
    throw new Error(
      `Budget window exceeded: requested ${requestedUnits}, available ${window.maxUnitsPerWindow - current}`
    );
  }

  budgetWindowUsage.set(window.windowKey, current + requestedUnits);
}

function refundWindowBudget(window: BudgetWindowPolicy | undefined, reservedUnits: number): void {
  if (!window) {
    return;
  }

  const current = budgetWindowUsage.get(window.windowKey) ?? 0;
  budgetWindowUsage.set(window.windowKey, Math.max(0, current - reservedUnits));
}

function adjustWindowBudget(
  window: BudgetWindowPolicy | undefined,
  reservedUnits: number,
  consumedUnits: number
): void {
  if (!window) {
    return;
  }

  const current = budgetWindowUsage.get(window.windowKey) ?? 0;
  const adjusted = current - reservedUnits + consumedUnits;
  budgetWindowUsage.set(window.windowKey, Math.max(0, adjusted));
}

export class AISdkClient {
  private readonly retryPolicy: RetryPolicy;
  private readonly defaultTimeoutMs: number;

  constructor(
    private readonly provider: AIProvider,
    private readonly options: AISdkOptions = {}
  ) {
    this.retryPolicy = resolveRetryPolicy(options.retryPolicy);
    this.defaultTimeoutMs = options.defaultTimeoutMs ?? 15_000;
  }

  async complete(request: AICompletionRequest): Promise<{ response: AICompletionResponse; record: AIInvocationRecord }> {
    validateRequest(request);

    const maxCostUnits = request.maxCostUnits ?? Number.POSITIVE_INFINITY;
    const timeoutMs = request.timeoutMs ?? this.defaultTimeoutMs;
    const reservedWindowUnits = Number.isFinite(maxCostUnits) ? Math.max(0, maxCostUnits) : 0;
    const startedAt = nowIso();
    const startedTs = Date.now();
    let attempts = 0;
    let lastError = '';

    reserveWindowBudget(this.options.budgetWindow, reservedWindowUnits);

    try {
      while (attempts < this.retryPolicy.maxAttempts) {
        attempts += 1;
        try {
          const response = await withTimeout(this.provider.complete(request), timeoutMs);
          if (response.totalCostUnits > maxCostUnits) {
            throw new Error(
              `Invocation cost exceeded limit: ${response.totalCostUnits} > ${maxCostUnits}`
            );
          }

          adjustWindowBudget(this.options.budgetWindow, reservedWindowUnits, response.totalCostUnits);

          const record: AIInvocationRecord = {
            provider: this.provider.id,
            model: request.model,
            startedAt,
            endedAt: nowIso(),
            durationMs: Date.now() - startedTs,
            attempts,
            costUnits: response.totalCostUnits,
            budgetWindowKey: this.options.budgetWindow?.windowKey
          };

          return {
            response,
            record
          };
        } catch (error) {
          lastError = normalizeError(error);
          if (attempts >= this.retryPolicy.maxAttempts) {
            break;
          }

          await delay(computeBackoff(this.retryPolicy, attempts));
        }
      }

      throw new Error(lastError || 'Invocation failed after retry attempts');
    } catch (error) {
      refundWindowBudget(this.options.budgetWindow, reservedWindowUnits);
      throw error;
    }
  }
}

export function resetBudgetWindowUsage(windowKey?: string): void {
  if (!windowKey) {
    budgetWindowUsage.clear();
    return;
  }

  budgetWindowUsage.delete(windowKey);
}

export function getBudgetWindowUsage(windowKey: string): number {
  return budgetWindowUsage.get(windowKey) ?? 0;
}
