import type { JobsOptions } from 'bullmq';
import type { QueuePriority } from './job-types';

export interface RetryPolicy {
  attempts: number;
  initialBackoffMs: number;
  maxBackoffMs: number;
  timeoutMs: number;
}

export const RETRY_POLICIES: Record<QueuePriority, RetryPolicy> = {
  critical: {
    attempts: 5,
    initialBackoffMs: 1_000,
    maxBackoffMs: 20_000,
    timeoutMs: 120_000
  },
  high: {
    attempts: 4,
    initialBackoffMs: 1_500,
    maxBackoffMs: 25_000,
    timeoutMs: 120_000
  },
  normal: {
    attempts: 3,
    initialBackoffMs: 2_000,
    maxBackoffMs: 30_000,
    timeoutMs: 120_000
  },
  low: {
    attempts: 3,
    initialBackoffMs: 2_500,
    maxBackoffMs: 40_000,
    timeoutMs: 180_000
  }
};

const PRIORITY_VALUE: Record<QueuePriority, number> = {
  critical: 1,
  high: 2,
  normal: 5,
  low: 10
};

export function resolveRetryPolicy(priority: QueuePriority): RetryPolicy {
  return RETRY_POLICIES[priority];
}

export function resolveBullMqPriority(priority: QueuePriority): number {
  return PRIORITY_VALUE[priority];
}

export function buildJobOptions(input: {
  priority: QueuePriority;
  repeatEveryMs?: number;
  timeoutMs?: number;
}): JobsOptions {
  const policy = resolveRetryPolicy(input.priority);
  return {
    attempts: policy.attempts,
    backoff: {
      type: 'exponential',
      delay: policy.initialBackoffMs
    },
    priority: resolveBullMqPriority(input.priority),
    removeOnComplete: {
      age: 24 * 60 * 60,
      count: 1_000
    },
    removeOnFail: {
      age: 7 * 24 * 60 * 60,
      count: 2_000
    },
    repeat: input.repeatEveryMs
      ? {
          every: Math.max(10_000, input.repeatEveryMs)
        }
      : undefined
  };
}
