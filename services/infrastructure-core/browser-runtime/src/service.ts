import { Queue, Worker, type Job } from 'bullmq';
import IORedis from 'ioredis';
import { chromium } from 'playwright';
import {
  checkBudget,
  commitSpend,
  configureBudget,
  getBudgetState
} from '../../../autonomy-control-layer/budget-governor/src/service';
import { recordAuditEvent } from '../../../governance-risk-engine/audit-risk-intelligence/src/service';

export const BROWSER_RUNTIME_QUEUE_NAME = 'browser-runtime-jobs';

export type BrowserActionType = 'goto' | 'click' | 'fill' | 'wait_for';

export interface BrowserAction {
  type: BrowserActionType;
  selector?: string;
  value?: string;
  url?: string;
  timeoutMs?: number;
  cost: number;
}

export interface BrowserRuntimeJobPayload {
  tenantId: string;
  workspaceId: string;
  objectiveId: string;
  agentId?: string;
  engineId?: string;
  startUrl: string;
  actions: BrowserAction[];
  maxSteps?: number;
  maxBudget: number;
}

export interface BrowserRuntimeJobResult {
  successful: boolean;
  executedSteps: number;
  spentBudget: number;
  logs: string[];
  error?: string;
}

interface BrowserRuntimeHooks {
  onLog?: (line: string) => Promise<void> | void;
  onProgress?: (progressPct: number) => Promise<void> | void;
}

export interface BrowserRuntimeJobSnapshot {
  id: string;
  state: string;
  progressPct: number;
  logs: string[];
  payload: BrowserRuntimeJobPayload;
  result?: BrowserRuntimeJobResult;
  failedReason?: string;
}

let redis: IORedis | undefined;
let queue: Queue<BrowserRuntimeJobPayload, BrowserRuntimeJobResult> | undefined;
let worker: Worker<BrowserRuntimeJobPayload, BrowserRuntimeJobResult> | undefined;
let degradedModeReason: string | undefined;
const localSnapshots = new Map<string, BrowserRuntimeJobSnapshot>();

function strictRuntime(): boolean {
  return process.env.AI_OFFICE_ENFORCE_REAL_MODE === 'true';
}

function requireRedisUrl(): string {
  const value = process.env.REDIS_URL?.trim();
  if (!value) {
    throw new Error('REDIS_URL is required for browser-runtime worker');
  }

  return value;
}

function maxAllowedSteps(): number {
  const parsed = Number(process.env.BROWSER_RUNTIME_MAX_STEPS ?? 30);
  return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 30;
}

function nowIso(): string {
  return new Date().toISOString();
}

function engineIdOf(payload: BrowserRuntimeJobPayload): string {
  return payload.engineId ?? 'browser-runtime';
}

function agentIdOf(payload: BrowserRuntimeJobPayload): string {
  return payload.agentId ?? engineIdOf(payload);
}

export function normalizeActionPlan(payload: BrowserRuntimeJobPayload): BrowserAction[] {
  const configuredMaxSteps = Math.max(1, payload.maxSteps ?? maxAllowedSteps());
  const hardLimit = maxAllowedSteps();
  const limit = Math.min(configuredMaxSteps, hardLimit);
  if (payload.actions.length > hardLimit) {
    throw new Error(`Browser job exceeds max step limit (${hardLimit})`);
  }

  return payload.actions.slice(0, limit);
}

function ensureBudgetPolicy(payload: BrowserRuntimeJobPayload): void {
  const scope = {
    tenantId: payload.tenantId,
    workspaceId: payload.workspaceId,
    agentId: agentIdOf(payload)
  };

  if (getBudgetState(engineIdOf(payload), scope)) {
    return;
  }

  configureBudget({
    engineId: engineIdOf(payload),
    tenantId: payload.tenantId,
    workspaceId: payload.workspaceId,
    agentId: agentIdOf(payload),
    monthlyCeiling: Math.max(1, payload.maxBudget),
    currency: 'USD',
    warningThresholdPct: 0.85
  });
}

function requiredSelector(action: BrowserAction): string {
  if (!action.selector) {
    throw new Error(`Action ${action.type} requires selector`);
  }

  return action.selector;
}

function requiredUrl(action: BrowserAction): string {
  if (!action.url) {
    throw new Error(`Action ${action.type} requires url`);
  }

  return action.url;
}

async function appendLog(
  logs: string[],
  message: string,
  hooks?: BrowserRuntimeHooks
): Promise<void> {
  const line = `${nowIso()} ${message}`;
  logs.push(line);
  console.log(`[browser-runtime] ${line}`);
  if (hooks?.onLog) {
    await hooks.onLog(line);
  }
}

async function executeStep(input: {
  job: BrowserRuntimeJobPayload;
  index: number;
  action: BrowserAction;
  page: import('playwright').Page;
  logs: string[];
  hooks?: BrowserRuntimeHooks;
}): Promise<void> {
  const timeout = input.action.timeoutMs ?? 30_000;
  switch (input.action.type) {
    case 'goto':
      await input.page.goto(requiredUrl(input.action), {
        waitUntil: 'domcontentloaded',
        timeout
      });
      break;
    case 'click':
      await input.page.click(requiredSelector(input.action), { timeout });
      break;
    case 'fill':
      await input.page.fill(requiredSelector(input.action), input.action.value ?? '', { timeout });
      break;
    case 'wait_for':
      await input.page.waitForSelector(requiredSelector(input.action), { timeout });
      break;
    default:
      throw new Error(`Unsupported browser action ${(input.action as BrowserAction).type}`);
  }

  await appendLog(
    input.logs,
    `step=${input.index + 1} action=${input.action.type} status=ok`,
    input.hooks
  );
}

async function processBrowserJob(
  payload: BrowserRuntimeJobPayload,
  hooks?: BrowserRuntimeHooks
): Promise<BrowserRuntimeJobResult> {
  const logs: string[] = [];
  const actions = normalizeActionPlan(payload);
  ensureBudgetPolicy(payload);

  const scope = {
    tenantId: payload.tenantId,
    workspaceId: payload.workspaceId,
    agentId: agentIdOf(payload)
  };
  const engineId = engineIdOf(payload);
  const maxBudget = Math.max(1, payload.maxBudget);
  let spentBudget = 0;
  let executedSteps = 0;

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    await appendLog(logs, `job-start objective=${payload.objectiveId}`, hooks);
    if (hooks?.onProgress) {
      await hooks.onProgress(0);
    }
    await page.goto(payload.startUrl, {
      waitUntil: 'domcontentloaded',
      timeout: 30_000
    });

    for (const [index, action] of actions.entries()) {
      const cost = Math.max(0, action.cost);
      if (spentBudget + cost > maxBudget) {
        throw new Error(`Action budget exceeded before step ${index + 1}`);
      }

      const budgetDecision = checkBudget(engineId, cost, scope);
      if (!budgetDecision.allowed) {
        throw new Error(`Budget governor blocked step ${index + 1}: ${budgetDecision.reason}`);
      }

      await executeStep({
        job: payload,
        index,
        action,
        page,
        logs,
        hooks
      });

      commitSpend({
        engineId,
        tenantId: payload.tenantId,
        workspaceId: payload.workspaceId,
        agentId: agentIdOf(payload),
        amount: cost,
        objectiveId: payload.objectiveId,
        note: `browser-runtime step ${index + 1} (${action.type})`
      });

      spentBudget += cost;
      executedSteps += 1;
      if (hooks?.onProgress) {
        const progress = Math.min(99, Math.floor((executedSteps / Math.max(actions.length, 1)) * 100));
        await hooks.onProgress(progress);
      }

      await recordAuditEvent({
        objectiveId: payload.objectiveId,
        engineId,
        tenantId: payload.tenantId,
        workspaceId: payload.workspaceId,
        agentId: agentIdOf(payload),
        action: `browser_${action.type}`,
        status: 'success',
        riskImpact: 4
      });
    }

    await appendLog(logs, `job-complete steps=${executedSteps} budget=${spentBudget}`, hooks);
    if (hooks?.onProgress) {
      await hooks.onProgress(100);
    }
    return {
      successful: true,
      executedSteps,
      spentBudget,
      logs
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await appendLog(logs, `job-failed error=${message}`, hooks);

    await recordAuditEvent({
      objectiveId: payload.objectiveId,
      engineId,
      tenantId: payload.tenantId,
      workspaceId: payload.workspaceId,
      agentId: agentIdOf(payload),
      action: 'browser_runtime_failed',
      status: 'failure',
      riskImpact: 22
    });
    if (hooks?.onProgress) {
      await hooks.onProgress(100);
    }

    return {
      successful: false,
      executedSteps,
      spentBudget,
      logs,
      error: message
    };
  } finally {
    await context.close();
    await browser.close();
  }
}

function requireQueue(): Queue<BrowserRuntimeJobPayload, BrowserRuntimeJobResult> {
  if (!queue) {
    throw new Error('Browser runtime queue is not initialized');
  }

  return queue;
}

function buildLocalJobId(payload: BrowserRuntimeJobPayload): string {
  return `local:${payload.tenantId}:${payload.workspaceId}:${payload.objectiveId}:${Date.now()}`;
}

export function getBrowserRuntimeMode(): { mode: 'queue' | 'degraded'; reason?: string } {
  if (queue && worker && redis) {
    return { mode: 'queue' };
  }

  return {
    mode: 'degraded',
    reason: degradedModeReason ?? 'queue_unavailable'
  };
}

async function runJobInDegradedMode(payload: BrowserRuntimeJobPayload): Promise<string> {
  const jobId = buildLocalJobId(payload);
  localSnapshots.set(jobId, {
    id: jobId,
    state: 'active',
    progressPct: 0,
    logs: [`${nowIso()} running in degraded mode (in-memory, no Redis queue)`],
    payload
  });

  const result = await processBrowserJob(payload, {
    onLog: async (line) => {
      const current = localSnapshots.get(jobId);
      if (!current) {
        return;
      }
      current.logs.push(line);
      localSnapshots.set(jobId, current);
    },
    onProgress: async (progressPct) => {
      const current = localSnapshots.get(jobId);
      if (!current) {
        return;
      }
      current.progressPct = progressPct;
      localSnapshots.set(jobId, current);
    }
  });

  const current = localSnapshots.get(jobId);
  if (current) {
    current.state = result.successful ? 'completed' : 'failed';
    current.progressPct = 100;
    current.result = result;
    current.failedReason = result.error;
    localSnapshots.set(jobId, current);
  }

  return jobId;
}

export async function startBrowserRuntimeWorker(): Promise<void> {
  if (worker && queue && redis) {
    return;
  }

  if (strictRuntime()) {
    requireRedisUrl();
  }

  const redisUrl = requireRedisUrl();
  const strict = strictRuntime();

  try {
    redis = new IORedis(redisUrl, {
      maxRetriesPerRequest: null,
      enableReadyCheck: true,
      lazyConnect: true,
      retryStrategy: () => null
    });
    redis.on('error', () => {
      // Startup probing handles downgrade/failure explicitly; avoid unhandled event noise.
    });

    await redis.connect();
    await redis.ping();

    queue = new Queue<BrowserRuntimeJobPayload, BrowserRuntimeJobResult>(BROWSER_RUNTIME_QUEUE_NAME, {
      connection: redis
    });

    worker = new Worker<BrowserRuntimeJobPayload, BrowserRuntimeJobResult>(
      BROWSER_RUNTIME_QUEUE_NAME,
      async (job: Job<BrowserRuntimeJobPayload, BrowserRuntimeJobResult>) =>
        processBrowserJob(job.data, {
          onLog: async (line) => {
            await job.log(line);
          },
          onProgress: async (progressPct) => {
            await job.updateProgress(progressPct);
          }
        }),
      {
        connection: redis,
        concurrency: Math.max(1, Number(process.env.BROWSER_RUNTIME_CONCURRENCY ?? 2))
      }
    );

    degradedModeReason = undefined;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (redis) {
      try {
        await redis.quit();
      } catch {
        // ignore cleanup errors while downgrading runtime mode
      }
    }
    redis = undefined;
    queue = undefined;
    worker = undefined;

    if (strict) {
      throw error;
    }

    degradedModeReason = `redis_unreachable: ${message}`;
    console.warn(
      `[browser-runtime] degraded mode enabled (${degradedModeReason}). Jobs will run in-process without BullMQ.`
    );
  }
}

export async function enqueueBrowserRuntimeJob(payload: BrowserRuntimeJobPayload): Promise<string> {
  if (!queue) {
    if (strictRuntime()) {
      throw new Error('Browser runtime queue is unavailable in strict mode');
    }
    return runJobInDegradedMode(payload);
  }

  const job = await queue.add('browser-task', payload, {
    removeOnComplete: {
      age: 24 * 60 * 60,
      count: 2000
    },
    removeOnFail: {
      age: 24 * 60 * 60,
      count: 2000
    }
  });

  return job.id ?? `${payload.tenantId}:${payload.workspaceId}:${payload.objectiveId}`;
}

function normalizeProgress(progress: unknown): number {
  if (typeof progress === 'number' && Number.isFinite(progress)) {
    return Math.max(0, Math.min(100, Math.floor(progress)));
  }

  if (
    progress &&
    typeof progress === 'object' &&
    'progress' in progress &&
    typeof (progress as { progress?: unknown }).progress === 'number'
  ) {
    return Math.max(0, Math.min(100, Math.floor((progress as { progress: number }).progress)));
  }

  return 0;
}

export async function getBrowserRuntimeJobSnapshot(
  jobId: string
): Promise<BrowserRuntimeJobSnapshot | undefined> {
  if (!queue) {
    return localSnapshots.get(jobId);
  }

  const runtimeQueue = requireQueue();
  const job = await runtimeQueue.getJob(jobId);
  if (!job) {
    return undefined;
  }

  const state = await job.getState();
  const logPayload = await runtimeQueue.getJobLogs(jobId, 0, 500, true);
  return {
    id: jobId,
    state,
    progressPct: normalizeProgress(job.progress),
    logs: logPayload.logs,
    payload: job.data,
    result: (job.returnvalue as BrowserRuntimeJobResult | undefined) ?? undefined,
    failedReason: job.failedReason ?? undefined
  };
}

export async function shutdownBrowserRuntimeWorker(): Promise<void> {
  if (worker) {
    await worker.close();
    worker = undefined;
  }

  if (queue) {
    await queue.close();
    queue = undefined;
  }

  if (redis) {
    await redis.quit();
    redis = undefined;
  }

  localSnapshots.clear();
  degradedModeReason = undefined;
}
