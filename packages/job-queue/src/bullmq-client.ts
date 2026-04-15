import {
  Queue,
  QueueEvents,
  Worker,
  type Job
} from 'bullmq';
import IORedis from 'ioredis';
import {
  buildJobOptions,
  resolveRetryPolicy
} from './retry-policies';
import {
  initializeObservability,
  recordQueueMetric,
  withTelemetrySpan
} from '../../observability-plane/src';
import type {
  DeadLetterJobPayload,
  ExternalActionJobPayload,
  ExternalActionJobResult,
  ExternalActionJobType,
  QueueEnqueueOptions,
  QueueMonitorSnapshot,
  QueuePriority,
  QueueProcessorContext,
  TenantQueueScope
} from './job-types';
import { tenantDlqName, tenantQueueName } from './job-types';

type Processor = (
  payload: ExternalActionJobPayload,
  context: QueueProcessorContext
) => Promise<ExternalActionJobResult>;

interface QueueRuntime {
  queue: Queue<ExternalActionJobPayload, ExternalActionJobResult, ExternalActionJobType>;
  dlq: Queue<DeadLetterJobPayload>;
  queueEvents: QueueEvents;
  worker: Worker<ExternalActionJobPayload, ExternalActionJobResult, ExternalActionJobType>;
}

interface QueueCounters {
  completed: number;
  failed: number;
  stalled: number;
  lastError?: string;
  lastCompletedAt?: string;
  lastFailedAt?: string;
}

const runtimes = new Map<string, QueueRuntime>();
const counters = new Map<string, QueueCounters>();
const processors = new Map<ExternalActionJobType, Processor>();
let redisConnection: IORedis | undefined;

function queueKey(scope: TenantQueueScope): string {
  return `${scope.tenantId}:${scope.workspaceId}`;
}

function nowIso(): string {
  return new Date().toISOString();
}

function strictRuntime(): boolean {
  return process.env.NODE_ENV === 'production' || process.env.AI_OFFICE_ENFORCE_REAL_MODE === 'true';
}

function resolveRedisConnection(): IORedis {
  if (redisConnection) {
    return redisConnection;
  }

  const redisUrl = process.env.REDIS_URL;
  if (!redisUrl) {
    throw new Error('REDIS_URL is required for job queue mode');
  }

  redisConnection = new IORedis(redisUrl, {
    maxRetriesPerRequest: null,
    enableReadyCheck: true
  });
  return redisConnection;
}

function withCounters(scope: TenantQueueScope): QueueCounters {
  const key = queueKey(scope);
  const existing = counters.get(key);
  if (existing) {
    return existing;
  }

  const fresh: QueueCounters = {
    completed: 0,
    failed: 0,
    stalled: 0
  };
  counters.set(key, fresh);
  return fresh;
}

async function pushToDeadLetterQueue(input: {
  runtime: QueueRuntime;
  job: Job<ExternalActionJobPayload, ExternalActionJobResult, ExternalActionJobType>;
  error: string;
}): Promise<void> {
  const payload: DeadLetterJobPayload = {
    original: input.job.data,
    failedAt: nowIso(),
    attemptsMade: input.job.attemptsMade,
    error: input.error,
    stacktrace: input.job.stacktrace ?? []
  };

  await input.runtime.dlq.add('dead-letter', payload, {
    removeOnComplete: {
      age: 30 * 24 * 60 * 60,
      count: 5_000
    },
    removeOnFail: {
      age: 30 * 24 * 60 * 60,
      count: 5_000
    }
  });
}

async function createRuntime(scope: TenantQueueScope): Promise<QueueRuntime> {
  await initializeObservability({
    serviceName: 'job-queue'
  });

  const key = queueKey(scope);
  const existing = runtimes.get(key);
  if (existing) {
    return existing;
  }

  const connection = resolveRedisConnection();
  const queueName = tenantQueueName(scope);
  const dlqName = tenantDlqName(scope);

  const queue = new Queue<ExternalActionJobPayload, ExternalActionJobResult, ExternalActionJobType>(
    queueName,
    { connection }
  );
  const dlq = new Queue<DeadLetterJobPayload>(dlqName, { connection });
  const queueEvents = new QueueEvents(queueName, { connection });

  const worker = new Worker<ExternalActionJobPayload, ExternalActionJobResult, ExternalActionJobType>(
    queueName,
    async (job: Job<ExternalActionJobPayload, ExternalActionJobResult, ExternalActionJobType>) => {
      const processor = processors.get(job.name as ExternalActionJobType);
      if (!processor) {
        throw new Error(`No processor registered for job type ${job.name}`);
      }

      return withTelemetrySpan(
        'job_queue.process_job',
        {
          tenantId: job.data.tenantId,
          workspaceId: job.data.workspaceId,
          agentId: job.data.agentId ?? job.data.engineId,
          goalId: job.data.goalId,
          objectiveId: job.data.objectiveId,
          actionType: job.data.actionType,
          toolkitSlug: job.data.toolkitSlug,
          executionMode: job.data.executionMode
        },
        async () =>
          processor(job.data, {
            queueName,
            jobId: job.id ?? 'unknown-job-id',
            attemptsMade: job.attemptsMade + 1
          })
      );
    },
    {
      connection,
      concurrency: Math.max(1, Number(process.env.JOB_QUEUE_CONCURRENCY ?? 20)),
      maxStalledCount: 2
    }
  );

  const state = withCounters(scope);

  worker.on('completed', () => {
    state.completed += 1;
    state.lastCompletedAt = nowIso();
  });

  worker.on('completed', (job) => {
    if (!job?.data) {
      return;
    }

    recordQueueMetric({
      tenantId: job.data.tenantId,
      workspaceId: job.data.workspaceId,
      agentId: job.data.agentId ?? job.data.engineId,
      goalId: job.data.goalId,
      objectiveId: job.data.objectiveId,
      actionType: job.data.actionType,
      toolkitSlug: job.data.toolkitSlug,
      executionMode: job.data.executionMode,
      event: 'completed',
      queueName
    });
  });

  worker.on('stalled', (jobId) => {
    state.stalled += 1;
    const runtime = runtimes.get(key);
    if (!runtime) {
      return;
    }

    void runtime.queue
      .getJob(jobId)
      .then((job) => {
        if (!job?.data) {
          return;
        }

        recordQueueMetric({
          tenantId: job.data.tenantId,
          workspaceId: job.data.workspaceId,
          agentId: job.data.agentId ?? job.data.engineId,
          goalId: job.data.goalId,
          objectiveId: job.data.objectiveId,
          actionType: job.data.actionType,
          toolkitSlug: job.data.toolkitSlug,
          executionMode: job.data.executionMode,
          event: 'stalled',
          queueName
        });
      })
      .catch(() => {
        // ignore stalled lookup failures
      });
  });

  worker.on(
    'failed',
    async (
      job: Job<ExternalActionJobPayload, ExternalActionJobResult, ExternalActionJobType> | undefined,
      error: Error
    ) => {
    if (!job) {
      return;
    }

    state.failed += 1;
    state.lastFailedAt = nowIso();
    state.lastError = error.message;

    const attemptsConfigured = Number(job.opts.attempts ?? resolveRetryPolicy('normal').attempts);
    if (job.attemptsMade >= attemptsConfigured) {
      await pushToDeadLetterQueue({
        runtime: runtimes.get(key) as QueueRuntime,
        job,
        error: error.message
      }).catch(() => {
        // ignore dead-letter write errors to avoid recursive failures
      });
    }

      recordQueueMetric({
        tenantId: job.data.tenantId,
        workspaceId: job.data.workspaceId,
        agentId: job.data.agentId ?? job.data.engineId,
        goalId: job.data.goalId,
        objectiveId: job.data.objectiveId,
        actionType: job.data.actionType,
        toolkitSlug: job.data.toolkitSlug,
        executionMode: job.data.executionMode,
        event: 'failed',
        queueName,
        attemptsMade: job.attemptsMade,
        error: error.message
      });
    }
  );

  const runtime: QueueRuntime = {
    queue,
    dlq,
    queueEvents,
    worker
  };

  runtimes.set(key, runtime);
  return runtime;
}

export function registerExternalActionProcessor(
  type: ExternalActionJobType,
  processor: Processor
): void {
  processors.set(type, processor);
}

export async function enqueueExternalActionJob(input: {
  payload: ExternalActionJobPayload;
  options?: QueueEnqueueOptions;
}): Promise<string> {
  const scope = {
    tenantId: input.payload.tenantId,
    workspaceId: input.payload.workspaceId
  };

  const runtime = await createRuntime(scope);
  const priority: QueuePriority = input.options?.priority ?? input.payload.priority;
  const job = await withTelemetrySpan(
    'job_queue.enqueue',
    {
      tenantId: input.payload.tenantId,
      workspaceId: input.payload.workspaceId,
      agentId: input.payload.agentId ?? input.payload.engineId,
      goalId: input.payload.goalId,
      objectiveId: input.payload.objectiveId,
      actionType: input.payload.actionType,
      toolkitSlug: input.payload.toolkitSlug,
      executionMode: input.payload.executionMode
    },
    async () =>
      runtime.queue.add(input.payload.jobType, input.payload, {
        ...buildJobOptions({
          priority,
          repeatEveryMs: input.options?.repeatEveryMs,
          timeoutMs: input.options?.timeoutMs
        }),
        jobId: input.payload.traceId
      })
  );

  recordQueueMetric({
    tenantId: input.payload.tenantId,
    workspaceId: input.payload.workspaceId,
    agentId: input.payload.agentId ?? input.payload.engineId,
    goalId: input.payload.goalId,
    objectiveId: input.payload.objectiveId,
    actionType: input.payload.actionType,
    toolkitSlug: input.payload.toolkitSlug,
    executionMode: input.payload.executionMode,
    event: 'queued',
    queueName: runtime.queue.name
  });

  return job.id ?? input.payload.traceId;
}

export async function executeExternalActionJob(input: {
  payload: ExternalActionJobPayload;
  options?: QueueEnqueueOptions;
}): Promise<ExternalActionJobResult> {
  if (!strictRuntime()) {
    const processor = processors.get(input.payload.jobType);
    if (!processor) {
      throw new Error(`No processor registered for job type ${input.payload.jobType}`);
    }

    return processor(input.payload, {
      queueName: 'inline-test-execution',
      jobId: input.payload.traceId,
      attemptsMade: 1
    });
  }

  const scope = {
    tenantId: input.payload.tenantId,
    workspaceId: input.payload.workspaceId
  };

  const runtime = await createRuntime(scope);

  const priority: QueuePriority = input.options?.priority ?? input.payload.priority;
  const job = await withTelemetrySpan(
    'job_queue.execute',
    {
      tenantId: input.payload.tenantId,
      workspaceId: input.payload.workspaceId,
      agentId: input.payload.agentId ?? input.payload.engineId,
      goalId: input.payload.goalId,
      objectiveId: input.payload.objectiveId,
      actionType: input.payload.actionType,
      toolkitSlug: input.payload.toolkitSlug,
      executionMode: input.payload.executionMode
    },
    async () =>
      runtime.queue.add(input.payload.jobType, input.payload, {
        ...buildJobOptions({
          priority,
          repeatEveryMs: input.options?.repeatEveryMs,
          timeoutMs: input.options?.timeoutMs
        }),
        jobId: input.payload.traceId
      })
  );

  recordQueueMetric({
    tenantId: input.payload.tenantId,
    workspaceId: input.payload.workspaceId,
    agentId: input.payload.agentId ?? input.payload.engineId,
    goalId: input.payload.goalId,
    objectiveId: input.payload.objectiveId,
    actionType: input.payload.actionType,
    toolkitSlug: input.payload.toolkitSlug,
    executionMode: input.payload.executionMode,
    event: 'queued',
    queueName: runtime.queue.name
  });

  const timeoutMs = input.options?.timeoutMs ?? resolveRetryPolicy(priority).timeoutMs;
  const result = (await job.waitUntilFinished(runtime.queueEvents, timeoutMs)) as ExternalActionJobResult;
  return result;
}

export async function getTenantQueueMonitoring(
  scope: TenantQueueScope
): Promise<QueueMonitorSnapshot> {
  const key = queueKey(scope);
  const queueName = tenantQueueName(scope);
  const dlqName = tenantDlqName(scope);

  const state = counters.get(key) ?? {
    completed: 0,
    failed: 0,
    stalled: 0
  };

  if (!strictRuntime()) {
    return {
      tenantId: scope.tenantId,
      workspaceId: scope.workspaceId,
      queueName,
      dlqName,
      completed: state.completed,
      failed: state.failed,
      stalled: state.stalled,
      active: 0,
      waiting: 0,
      delayed: 0,
      paused: 0,
      dlqWaiting: 0,
      lastError: state.lastError,
      lastCompletedAt: state.lastCompletedAt,
      lastFailedAt: state.lastFailedAt
    };
  }

  const runtime = await createRuntime(scope);
  const counts = await runtime.queue.getJobCounts('active', 'waiting', 'delayed', 'paused');
  const dlqCounts = await runtime.dlq.getJobCounts('waiting');

  return {
    tenantId: scope.tenantId,
    workspaceId: scope.workspaceId,
    queueName,
    dlqName,
    completed: state.completed,
    failed: state.failed,
    stalled: state.stalled,
    active: counts.active ?? 0,
    waiting: counts.waiting ?? 0,
    delayed: counts.delayed ?? 0,
    paused: counts.paused ?? 0,
    dlqWaiting: dlqCounts.waiting ?? 0,
    lastError: state.lastError,
    lastCompletedAt: state.lastCompletedAt,
    lastFailedAt: state.lastFailedAt
  };
}

export async function shutdownJobQueue(): Promise<void> {
  for (const runtime of runtimes.values()) {
    await runtime.worker.close();
    await runtime.queue.close();
    await runtime.dlq.close();
    await runtime.queueEvents.close();
  }
  runtimes.clear();
  counters.clear();

  if (redisConnection) {
    await redisConnection.quit();
    redisConnection = undefined;
  }
}
