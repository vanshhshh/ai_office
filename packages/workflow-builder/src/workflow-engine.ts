export type WorkflowStatus = 'completed' | 'failed';
export type StepStatus = 'completed' | 'failed' | 'skipped' | 'rolled_back';
export type RetryStrategy = 'fixed' | 'exponential';

export interface RetryPolicy {
  maxAttempts: number;
  backoffMs: number;
  maxBackoffMs?: number;
  strategy?: RetryStrategy;
}

export interface StepResult<TState> {
  patch?: Partial<TState> | ((state: TState) => TState);
  note?: string;
}

export interface StepContext<TState> {
  workflowId: string;
  runId: string;
  stepId: string;
  state: Readonly<TState>;
}

export interface RollbackContext<TState> {
  workflowId: string;
  runId: string;
  stepId: string;
  state: TState;
  reason: string;
}

export interface WorkflowStep<TState> {
  id: string;
  description?: string;
  timeoutMs?: number;
  retryPolicy?: Partial<RetryPolicy>;
  run: (context: StepContext<TState>) => StepResult<TState> | Promise<StepResult<TState>>;
  rollback?: (context: RollbackContext<TState>) => void | Promise<void>;
}

export interface WorkflowDefinition<TState> {
  id: string;
  initialState: TState;
  steps: WorkflowStep<TState>[];
  continueOnError?: boolean;
  maxDurationMs?: number;
}

export interface StepExecution {
  stepId: string;
  status: StepStatus;
  attempts: number;
  startedAt: string;
  endedAt: string;
  durationMs: number;
  note?: string;
  error?: string;
}

export interface WorkflowRunResult<TState> {
  workflowId: string;
  runId: string;
  status: WorkflowStatus;
  startedAt: string;
  endedAt: string;
  durationMs: number;
  state: TState;
  steps: StepExecution[];
  error?: string;
}

export type WorkflowEventType =
  | 'workflow_started'
  | 'step_started'
  | 'step_retry'
  | 'step_completed'
  | 'step_failed'
  | 'step_rolled_back'
  | 'workflow_completed'
  | 'workflow_failed';

export interface WorkflowEvent {
  type: WorkflowEventType;
  workflowId: string;
  runId: string;
  stepId?: string;
  attempt?: number;
  message?: string;
  timestamp: string;
}

export interface WorkflowRunOptions {
  runId?: string;
  onEvent?: (event: WorkflowEvent) => void;
}

const DEFAULT_RETRY_POLICY: RetryPolicy = {
  maxAttempts: 2,
  backoffMs: 250,
  maxBackoffMs: 5_000,
  strategy: 'exponential'
};

function nowIso(): string {
  return new Date().toISOString();
}

function createRunId(prefix: string): string {
  return `${prefix}:${Date.now()}:${Math.random().toString(16).slice(2, 8)}`;
}

function delay(ms: number): Promise<void> {
  if (ms <= 0) {
    return Promise.resolve();
  }

  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function resolveRetryPolicy(input?: Partial<RetryPolicy>): RetryPolicy {
  const defaultMaxBackoff = DEFAULT_RETRY_POLICY.maxBackoffMs ?? 0;

  return {
    maxAttempts: Math.max(1, input?.maxAttempts ?? DEFAULT_RETRY_POLICY.maxAttempts),
    backoffMs: Math.max(0, input?.backoffMs ?? DEFAULT_RETRY_POLICY.backoffMs),
    maxBackoffMs: Math.max(0, input?.maxBackoffMs ?? defaultMaxBackoff),
    strategy: input?.strategy ?? DEFAULT_RETRY_POLICY.strategy
  };
}

function computeBackoff(policy: RetryPolicy, attempt: number): number {
  const base = policy.strategy === 'fixed' ? policy.backoffMs : policy.backoffMs * Math.pow(2, Math.max(0, attempt - 1));
  const capped = policy.maxBackoffMs === undefined ? base : Math.min(base, policy.maxBackoffMs);
  return Math.max(0, Math.round(capped));
}

function withTimeout<T>(promise: Promise<T>, timeoutMs?: number): Promise<T> {
  if (!timeoutMs || timeoutMs <= 0) {
    return promise;
  }

  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`Step timed out after ${timeoutMs}ms`));
    }, timeoutMs);

    promise
      .then((result) => {
        clearTimeout(timer);
        resolve(result);
      })
      .catch((error) => {
        clearTimeout(timer);
        reject(error);
      });
  });
}

function cloneState<TState>(state: TState): TState {
  return typeof structuredClone === 'function'
    ? structuredClone(state)
    : JSON.parse(JSON.stringify(state)) as TState;
}

function applyPatch<TState>(state: TState, patch?: Partial<TState> | ((current: TState) => TState)): TState {
  if (!patch) {
    return state;
  }

  if (typeof patch === 'function') {
    return patch(state);
  }

  if (typeof state !== 'object' || state === null) {
    return patch as TState;
  }

  return {
    ...(state as Record<string, unknown>),
    ...(patch as Record<string, unknown>)
  } as TState;
}

function normalizeError(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  if (typeof error === 'string') {
    return error;
  }

  return 'Unknown workflow error';
}

function emitEvent(
  options: WorkflowRunOptions,
  event: Omit<WorkflowEvent, 'timestamp'>
): void {
  if (!options.onEvent) {
    return;
  }

  options.onEvent({
    ...event,
    timestamp: nowIso()
  });
}

export class WorkflowEngine<TState> {
  constructor(private readonly definition: WorkflowDefinition<TState>) {}

  async run(overrides?: Partial<TState>, options: WorkflowRunOptions = {}): Promise<WorkflowRunResult<TState>> {
    const startedAt = nowIso();
    const runId = options.runId ?? createRunId(this.definition.id);
    let state = cloneState(this.definition.initialState);
    state = applyPatch(state, overrides);

    const executions: StepExecution[] = [];
    const executedWithRollback: WorkflowStep<TState>[] = [];

    emitEvent(options, {
      type: 'workflow_started',
      workflowId: this.definition.id,
      runId
    });

    const workflowStartTs = Date.now();

    for (const step of this.definition.steps) {
      if (
        typeof this.definition.maxDurationMs === 'number' &&
        this.definition.maxDurationMs > 0 &&
        Date.now() - workflowStartTs >= this.definition.maxDurationMs
      ) {
        const endedAt = nowIso();
        const result: WorkflowRunResult<TState> = {
          workflowId: this.definition.id,
          runId,
          status: 'failed',
          startedAt,
          endedAt,
          durationMs: Date.now() - workflowStartTs,
          state,
          steps: executions,
          error: `Workflow exceeded max duration of ${this.definition.maxDurationMs}ms`
        };

        emitEvent(options, {
          type: 'workflow_failed',
          workflowId: this.definition.id,
          runId,
          message: result.error
        });

        return result;
      }

      const execution = await this.executeStep(step, state, runId, options);
      executions.push(execution.result);

      if (execution.result.status === 'completed') {
        state = execution.nextState;
        if (step.rollback) {
          executedWithRollback.push(step);
        }
        continue;
      }

      if (execution.result.status === 'failed' && !this.definition.continueOnError) {
        await this.rollbackExecutedSteps(state, runId, executedWithRollback, options, execution.result.error ?? 'Step failed');

        const endedAt = nowIso();
        const failedResult: WorkflowRunResult<TState> = {
          workflowId: this.definition.id,
          runId,
          status: 'failed',
          startedAt,
          endedAt,
          durationMs: Date.now() - workflowStartTs,
          state,
          steps: executions,
          error: execution.result.error ?? 'Step failed'
        };

        emitEvent(options, {
          type: 'workflow_failed',
          workflowId: this.definition.id,
          runId,
          stepId: step.id,
          message: failedResult.error
        });

        return failedResult;
      }
    }

    const endedAt = nowIso();
    const completedResult: WorkflowRunResult<TState> = {
      workflowId: this.definition.id,
      runId,
      status: 'completed',
      startedAt,
      endedAt,
      durationMs: Date.now() - workflowStartTs,
      state,
      steps: executions
    };

    emitEvent(options, {
      type: 'workflow_completed',
      workflowId: this.definition.id,
      runId
    });

    return completedResult;
  }

  private async executeStep(
    step: WorkflowStep<TState>,
    currentState: TState,
    runId: string,
    options: WorkflowRunOptions
  ): Promise<{ result: StepExecution; nextState: TState }> {
    const retryPolicy = resolveRetryPolicy(step.retryPolicy);
    const stepStart = Date.now();
    const startedAt = nowIso();
    let attempts = 0;
    let nextState = currentState;

    emitEvent(options, {
      type: 'step_started',
      workflowId: this.definition.id,
      runId,
      stepId: step.id
    });

    while (attempts < retryPolicy.maxAttempts) {
      attempts += 1;
      try {
        const result = await withTimeout(
          Promise.resolve(
            step.run({
              workflowId: this.definition.id,
              runId,
              stepId: step.id,
              state: nextState
            })
          ),
          step.timeoutMs
        );

        nextState = applyPatch(nextState, result.patch);
        const completed: StepExecution = {
          stepId: step.id,
          status: 'completed',
          attempts,
          startedAt,
          endedAt: nowIso(),
          durationMs: Date.now() - stepStart,
          note: result.note
        };

        emitEvent(options, {
          type: 'step_completed',
          workflowId: this.definition.id,
          runId,
          stepId: step.id,
          attempt: attempts,
          message: result.note
        });

        return {
          result: completed,
          nextState
        };
      } catch (error) {
        const message = normalizeError(error);

        if (attempts >= retryPolicy.maxAttempts) {
          const failed: StepExecution = {
            stepId: step.id,
            status: 'failed',
            attempts,
            startedAt,
            endedAt: nowIso(),
            durationMs: Date.now() - stepStart,
            error: message
          };

          emitEvent(options, {
            type: 'step_failed',
            workflowId: this.definition.id,
            runId,
            stepId: step.id,
            attempt: attempts,
            message
          });

          return {
            result: failed,
            nextState
          };
        }

        emitEvent(options, {
          type: 'step_retry',
          workflowId: this.definition.id,
          runId,
          stepId: step.id,
          attempt: attempts,
          message
        });

        await delay(computeBackoff(retryPolicy, attempts));
      }
    }

    const unexpected: StepExecution = {
      stepId: step.id,
      status: 'failed',
      attempts,
      startedAt,
      endedAt: nowIso(),
      durationMs: Date.now() - stepStart,
      error: 'Unexpected retry loop termination'
    };

    return {
      result: unexpected,
      nextState
    };
  }

  private async rollbackExecutedSteps(
    currentState: TState,
    runId: string,
    executedWithRollback: WorkflowStep<TState>[],
    options: WorkflowRunOptions,
    reason: string
  ): Promise<void> {
    for (let index = executedWithRollback.length - 1; index >= 0; index -= 1) {
      const step = executedWithRollback[index];
      if (!step.rollback) {
        continue;
      }

      try {
        await step.rollback({
          workflowId: this.definition.id,
          runId,
          stepId: step.id,
          state: currentState,
          reason
        });

        emitEvent(options, {
          type: 'step_rolled_back',
          workflowId: this.definition.id,
          runId,
          stepId: step.id,
          message: reason
        });
      } catch (rollbackError) {
        emitEvent(options, {
          type: 'step_rolled_back',
          workflowId: this.definition.id,
          runId,
          stepId: step.id,
          message: `Rollback error: ${normalizeError(rollbackError)}`
        });
      }
    }
  }
}
