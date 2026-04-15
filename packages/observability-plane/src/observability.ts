import {
  metrics,
  trace,
  SpanStatusCode,
  type Attributes,
  type Counter,
  type Histogram,
  type Span
} from '@opentelemetry/api';
import { OTLPMetricExporter } from '@opentelemetry/exporter-metrics-otlp-http';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
import { Resource } from '@opentelemetry/resources';
import { NodeSDK } from '@opentelemetry/sdk-node';
import {
  ConsoleMetricExporter,
  PeriodicExportingMetricReader
} from '@opentelemetry/sdk-metrics';
import { ConsoleSpanExporter } from '@opentelemetry/sdk-trace-base';
import { SemanticResourceAttributes } from '@opentelemetry/semantic-conventions';

export type ExecutionMode = 'real' | 'fallback';

export interface ObservabilityScope {
  tenantId?: string;
  workspaceId?: string;
  agentId?: string;
  goalId?: string;
  objectiveId?: string;
  actionType?: string;
  toolkitSlug?: string;
  executionMode?: ExecutionMode;
}

export interface ActionExecutionMetricInput extends ObservabilityScope {
  success: boolean;
  durationMs?: number;
  costSpend?: number;
  error?: string;
}

export interface CycleExecutionMetricInput extends ObservabilityScope {
  durationMs: number;
  costSpend: number;
  realActions: number;
  fallbackActions: number;
  errors?: number;
}

export interface QueueMetricInput extends ObservabilityScope {
  event: 'queued' | 'completed' | 'failed' | 'stalled';
  queueName: string;
  durationMs?: number;
  attemptsMade?: number;
  error?: string;
}

export interface SloSnapshot {
  tenantId: string;
  workspaceId: string;
  windowStartedAt: string;
  windowEndsAt: string;
  actionSuccessRate: number;
  fallbackRate: number;
  errorRate: number;
  meanCycleTimeSeconds: number;
  totals: {
    actions: number;
    successfulActions: number;
    fallbackActions: number;
    errors: number;
    cycles: number;
    spend: number;
  };
  targets: {
    actionSuccessMin: number;
    fallbackRateMax: number;
    meanCycleTimeMaxSeconds: number;
    fallbackRateThrottle: number;
    errorRateThrottle: number;
  };
  status: {
    actionSuccess: 'pass' | 'fail';
    fallbackRate: 'pass' | 'fail';
    meanCycleTime: 'pass' | 'fail';
    autoThrottle: 'active' | 'inactive';
  };
}

export interface AutonomyThrottleState {
  tenantId: string;
  workspaceId: string;
  pauseNonCriticalAgents: boolean;
  reason: string;
  fallbackRate: number;
  errorRate: number;
  evaluatedAt: string;
}

interface ScopeWindowStats {
  tenantId: string;
  workspaceId: string;
  windowStartedAtMs: number;
  actions: number;
  successfulActions: number;
  fallbackActions: number;
  errors: number;
  cycles: number;
  cycleDurationMsTotal: number;
  spendTotal: number;
}

interface InstrumentRegistry {
  actionCounter: Counter;
  actionSuccessCounter: Counter;
  actionFailureCounter: Counter;
  fallbackCounter: Counter;
  errorCounter: Counter;
  queueQueuedCounter: Counter;
  queueCompletedCounter: Counter;
  queueFailedCounter: Counter;
  queueStalledCounter: Counter;
  knowledgeGraphWriteCounter: Counter;
  knowledgeGraphWriteErrorCounter: Counter;
  cycleDurationHistogram: Histogram;
  actionDurationHistogram: Histogram;
  costSpendHistogram: Histogram;
}

const meter = metrics.getMeter('ai-office-os.observability', '0.1.0');
const tracer = trace.getTracer('ai-office-os.observability', '0.1.0');
const defaultWindowMs = 15 * 60 * 1000;
const ACTION_SUCCESS_MIN = 0.95;
const FALLBACK_RATE_MAX = 0.10;
const MEAN_CYCLE_TIME_MAX_SECONDS = 300;
const FALLBACK_RATE_THROTTLE = 0.20;
const ERROR_RATE_THROTTLE = 0.15;

const scopeWindows = new Map<string, ScopeWindowStats>();
const throttleStateByScope = new Map<string, AutonomyThrottleState>();
let instrumentRegistry: InstrumentRegistry | undefined;
let gaugesRegistered = false;
let sdk: NodeSDK | undefined;
let sdkInitPromise: Promise<void> | undefined;

function nowIso(): string {
  return new Date().toISOString();
}

function windowMs(): number {
  const parsed = Number(process.env.OBSERVABILITY_WINDOW_MS ?? defaultWindowMs);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return defaultWindowMs;
  }

  return parsed;
}

function asNumber(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }

  return Number(value.toFixed(6));
}

function nonEmpty(value: string | undefined): string | undefined {
  if (!value || value.trim().length === 0) {
    return undefined;
  }

  return value;
}

function scopeKey(scope: Pick<ObservabilityScope, 'tenantId' | 'workspaceId'>): string {
  return `${scope.tenantId ?? 'public'}:${scope.workspaceId ?? 'default'}`;
}

function telemetryEnabled(): boolean {
  const explicit = process.env.OTEL_ENABLED;
  if (explicit === 'true') {
    return true;
  }

  if (explicit === 'false') {
    return false;
  }

  return Boolean(process.env.OTEL_EXPORTER_OTLP_ENDPOINT || process.env.OTEL_CONSOLE_EXPORTER === 'true');
}

function endpointUrl(base: string, suffix: 'v1/traces' | 'v1/metrics'): string {
  const trimmed = base.endsWith('/') ? base.slice(0, -1) : base;
  if (trimmed.endsWith('/v1/traces') || trimmed.endsWith('/v1/metrics')) {
    return trimmed;
  }

  return `${trimmed}/${suffix}`;
}

function emitStructured(event: string, payload: Record<string, unknown>): void {
  if (process.env.OBSERVABILITY_STRUCTURED_LOGS === 'false') {
    return;
  }

  console.log(
    JSON.stringify({
      level: 'info',
      source: 'observability-plane',
      event,
      timestamp: nowIso(),
      ...payload
    })
  );
}

function toTelemetryAttributes(scope?: ObservabilityScope): Attributes {
  const attributes: Attributes = {};

  const tenantId = nonEmpty(scope?.tenantId);
  if (tenantId) {
    attributes.tenant_id = tenantId;
  }

  const workspaceId = nonEmpty(scope?.workspaceId);
  if (workspaceId) {
    attributes.workspace_id = workspaceId;
  }

  const agentId = nonEmpty(scope?.agentId);
  if (agentId) {
    attributes.agent_id = agentId;
  }

  const goalId = nonEmpty(scope?.goalId);
  if (goalId) {
    attributes.goal_id = goalId;
  }

  const objectiveId = nonEmpty(scope?.objectiveId);
  if (objectiveId) {
    attributes.objective_id = objectiveId;
  }

  const actionType = nonEmpty(scope?.actionType);
  if (actionType) {
    attributes.action_type = actionType;
  }

  const toolkitSlug = nonEmpty(scope?.toolkitSlug);
  if (toolkitSlug) {
    attributes.toolkit_slug = toolkitSlug;
  }

  const executionMode = nonEmpty(scope?.executionMode);
  if (executionMode) {
    attributes.execution_mode = executionMode;
  }

  return attributes;
}

function ensureScopeWindow(scope: Pick<ObservabilityScope, 'tenantId' | 'workspaceId'>): ScopeWindowStats {
  const key = scopeKey(scope);
  const existing = scopeWindows.get(key);
  const startedAtMs = Date.now();

  if (!existing) {
    const fresh: ScopeWindowStats = {
      tenantId: scope.tenantId ?? 'public',
      workspaceId: scope.workspaceId ?? 'default',
      windowStartedAtMs: startedAtMs,
      actions: 0,
      successfulActions: 0,
      fallbackActions: 0,
      errors: 0,
      cycles: 0,
      cycleDurationMsTotal: 0,
      spendTotal: 0
    };
    scopeWindows.set(key, fresh);
    return fresh;
  }

  if (startedAtMs - existing.windowStartedAtMs > windowMs()) {
    existing.windowStartedAtMs = startedAtMs;
    existing.actions = 0;
    existing.successfulActions = 0;
    existing.fallbackActions = 0;
    existing.errors = 0;
    existing.cycles = 0;
    existing.cycleDurationMsTotal = 0;
    existing.spendTotal = 0;
  }

  return existing;
}

function computeSlo(window: ScopeWindowStats): SloSnapshot {
  const actions = Math.max(window.actions, 0);
  const successful = Math.max(window.successfulActions, 0);
  const fallback = Math.max(window.fallbackActions, 0);
  const errors = Math.max(window.errors, 0);
  const cycles = Math.max(window.cycles, 0);
  const actionSuccessRate = actions > 0 ? successful / actions : 1;
  const fallbackRate = actions > 0 ? fallback / actions : 0;
  const errorRate = actions > 0 ? errors / actions : 0;
  const meanCycleTimeSeconds =
    cycles > 0 ? window.cycleDurationMsTotal / cycles / 1_000 : 0;

  const autoThrottle = fallbackRate > FALLBACK_RATE_THROTTLE || errorRate > ERROR_RATE_THROTTLE;

  return {
    tenantId: window.tenantId,
    workspaceId: window.workspaceId,
    windowStartedAt: new Date(window.windowStartedAtMs).toISOString(),
    windowEndsAt: new Date(window.windowStartedAtMs + windowMs()).toISOString(),
    actionSuccessRate: asNumber(actionSuccessRate),
    fallbackRate: asNumber(fallbackRate),
    errorRate: asNumber(errorRate),
    meanCycleTimeSeconds: asNumber(meanCycleTimeSeconds),
    totals: {
      actions,
      successfulActions: successful,
      fallbackActions: fallback,
      errors,
      cycles,
      spend: asNumber(window.spendTotal)
    },
    targets: {
      actionSuccessMin: ACTION_SUCCESS_MIN,
      fallbackRateMax: FALLBACK_RATE_MAX,
      meanCycleTimeMaxSeconds: MEAN_CYCLE_TIME_MAX_SECONDS,
      fallbackRateThrottle: FALLBACK_RATE_THROTTLE,
      errorRateThrottle: ERROR_RATE_THROTTLE
    },
    status: {
      actionSuccess: actionSuccessRate >= ACTION_SUCCESS_MIN ? 'pass' : 'fail',
      fallbackRate: fallbackRate < FALLBACK_RATE_MAX ? 'pass' : 'fail',
      meanCycleTime: meanCycleTimeSeconds < MEAN_CYCLE_TIME_MAX_SECONDS ? 'pass' : 'fail',
      autoThrottle: autoThrottle ? 'active' : 'inactive'
    }
  };
}

function updateThrottleState(window: ScopeWindowStats): AutonomyThrottleState {
  const snapshot = computeSlo(window);
  const pause = snapshot.status.autoThrottle === 'active';
  const reason = pause
    ? `Auto-throttle active (fallback_rate=${snapshot.fallbackRate.toFixed(3)}, error_rate=${snapshot.errorRate.toFixed(3)})`
    : 'SLOs within throttle thresholds';

  const key = scopeKey(window);
  const next: AutonomyThrottleState = {
    tenantId: window.tenantId,
    workspaceId: window.workspaceId,
    pauseNonCriticalAgents: pause,
    reason,
    fallbackRate: snapshot.fallbackRate,
    errorRate: snapshot.errorRate,
    evaluatedAt: nowIso()
  };

  const previous = throttleStateByScope.get(key);
  throttleStateByScope.set(key, next);

  if (!previous || previous.pauseNonCriticalAgents !== next.pauseNonCriticalAgents) {
    emitStructured('auto_throttle_state_changed', {
      tenant_id: next.tenantId,
      workspace_id: next.workspaceId,
      pause_non_critical_agents: next.pauseNonCriticalAgents,
      reason: next.reason,
      fallback_rate: next.fallbackRate,
      error_rate: next.errorRate
    });
  }

  return next;
}

function ensureInstruments(): InstrumentRegistry {
  if (instrumentRegistry) {
    return instrumentRegistry;
  }

  const actionCounter = meter.createCounter('actions_executed', {
    description: 'Total autonomous external actions attempted'
  });
  const actionSuccessCounter = meter.createCounter('actions_successful', {
    description: 'Total successful autonomous actions'
  });
  const actionFailureCounter = meter.createCounter('actions_failed', {
    description: 'Total failed autonomous actions'
  });
  const fallbackCounter = meter.createCounter('fallback_count', {
    description: 'Total fallback-mode autonomous actions'
  });
  const errorCounter = meter.createCounter('error_count', {
    description: 'Total autonomous action errors'
  });
  const queueQueuedCounter = meter.createCounter('queue_jobs_queued_total', {
    description: 'Total jobs queued for external actions'
  });
  const queueCompletedCounter = meter.createCounter('queue_jobs_completed_total', {
    description: 'Total jobs completed in the reliability queue'
  });
  const queueFailedCounter = meter.createCounter('queue_jobs_failed_total', {
    description: 'Total jobs failed in the reliability queue'
  });
  const queueStalledCounter = meter.createCounter('queue_jobs_stalled_total', {
    description: 'Total jobs stalled in the reliability queue'
  });
  const knowledgeGraphWriteCounter = meter.createCounter('knowledge_graph_writes_total', {
    description: 'Total knowledge graph write operations'
  });
  const knowledgeGraphWriteErrorCounter = meter.createCounter('knowledge_graph_write_errors_total', {
    description: 'Total failed knowledge graph write operations'
  });
  const cycleDurationHistogram = meter.createHistogram('cycle_duration', {
    description: 'Enterprise cycle duration in seconds',
    unit: 's'
  });
  const actionDurationHistogram = meter.createHistogram('action_duration', {
    description: 'External action duration in seconds',
    unit: 's'
  });
  const costSpendHistogram = meter.createHistogram('cost_spend', {
    description: 'Cost spend reported by autonomous cycles/actions',
    unit: 'currency'
  });

  instrumentRegistry = {
    actionCounter,
    actionSuccessCounter,
    actionFailureCounter,
    fallbackCounter,
    errorCounter,
    queueQueuedCounter,
    queueCompletedCounter,
    queueFailedCounter,
    queueStalledCounter,
    knowledgeGraphWriteCounter,
    knowledgeGraphWriteErrorCounter,
    cycleDurationHistogram,
    actionDurationHistogram,
    costSpendHistogram
  };

  if (!gaugesRegistered) {
    const actionSuccessRateGauge = meter.createObservableGauge('action_success_rate', {
      description: 'Successful actions / total actions in active window'
    });
    const fallbackRateGauge = meter.createObservableGauge('fallback_rate', {
      description: 'Fallback actions / total actions in active window'
    });
    const errorRateGauge = meter.createObservableGauge('error_rate', {
      description: 'Failed actions / total actions in active window'
    });
    const meanCycleTimeGauge = meter.createObservableGauge('mean_cycle_time_seconds', {
      description: 'Average cycle time in seconds in active window',
      unit: 's'
    });

    meter.addBatchObservableCallback((observableResult) => {
      for (const window of scopeWindows.values()) {
        const snapshot = computeSlo(window);
        const attrs = toTelemetryAttributes({
          tenantId: window.tenantId,
          workspaceId: window.workspaceId
        });
        observableResult.observe(actionSuccessRateGauge, snapshot.actionSuccessRate, attrs);
        observableResult.observe(fallbackRateGauge, snapshot.fallbackRate, attrs);
        observableResult.observe(errorRateGauge, snapshot.errorRate, attrs);
        observableResult.observe(meanCycleTimeGauge, snapshot.meanCycleTimeSeconds, attrs);
      }
    }, [actionSuccessRateGauge, fallbackRateGauge, errorRateGauge, meanCycleTimeGauge]);

    gaugesRegistered = true;
  }

  return instrumentRegistry;
}

export async function initializeObservability(options?: {
  serviceName?: string;
  serviceVersion?: string;
}): Promise<void> {
  ensureInstruments();

  if (sdk || sdkInitPromise) {
    if (sdkInitPromise) {
      await sdkInitPromise;
    }
    return;
  }

  if (!telemetryEnabled()) {
    return;
  }

  const serviceName = options?.serviceName ?? 'ai-office-os-autonomy-runtime';
  const serviceVersion = options?.serviceVersion ?? '0.1.0';

  sdkInitPromise = (async () => {
    const otlpEndpoint = process.env.OTEL_EXPORTER_OTLP_ENDPOINT;
    const traceExporter = otlpEndpoint
      ? new OTLPTraceExporter({
          url: endpointUrl(otlpEndpoint, 'v1/traces')
        })
      : new ConsoleSpanExporter();

    const metricExporter = otlpEndpoint
      ? new OTLPMetricExporter({
          url: endpointUrl(otlpEndpoint, 'v1/metrics')
        })
      : new ConsoleMetricExporter();

    const metricReader = new PeriodicExportingMetricReader({
      exporter: metricExporter,
      exportIntervalMillis: Math.max(10_000, Number(process.env.OTEL_EXPORT_INTERVAL_MS ?? 30_000))
    });

    sdk = new NodeSDK({
      resource: new Resource({
        [SemanticResourceAttributes.SERVICE_NAME]: serviceName,
        [SemanticResourceAttributes.SERVICE_VERSION]: serviceVersion,
        [SemanticResourceAttributes.DEPLOYMENT_ENVIRONMENT]: process.env.NODE_ENV ?? 'development'
      }),
      traceExporter,
      metricReader
    });

    await sdk.start();
    emitStructured('otel_sdk_started', {
      service_name: serviceName,
      exporter: otlpEndpoint ? 'otlp' : 'console'
    });
  })().catch((error) => {
    const message = error instanceof Error ? error.message : String(error);
    emitStructured('otel_sdk_start_failed', {
      error: message
    });
    sdk = undefined;
  }).finally(() => {
    sdkInitPromise = undefined;
  });

  await sdkInitPromise;
}

export async function shutdownObservability(): Promise<void> {
  if (!sdk) {
    return;
  }

  const activeSdk = sdk;
  sdk = undefined;
  await activeSdk.shutdown();
}

export async function withTelemetrySpan<T>(
  name: string,
  scope: ObservabilityScope,
  operation: (span: Span) => Promise<T>
): Promise<T> {
  ensureInstruments();

  return tracer.startActiveSpan(name, { attributes: toTelemetryAttributes(scope) }, async (span) => {
    try {
      const result = await operation(span);
      span.setStatus({ code: SpanStatusCode.OK });
      return result;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      span.recordException(error instanceof Error ? error : new Error(message));
      span.setStatus({
        code: SpanStatusCode.ERROR,
        message
      });
      throw error;
    } finally {
      span.end();
    }
  });
}

export function startTelemetrySpan(name: string, scope: ObservabilityScope): Span {
  ensureInstruments();
  return tracer.startSpan(name, {
    attributes: toTelemetryAttributes(scope)
  });
}

export function recordActionExecution(input: ActionExecutionMetricInput): void {
  const instruments = ensureInstruments();
  const attrs = toTelemetryAttributes(input);

  instruments.actionCounter.add(1, attrs);
  if (input.success) {
    instruments.actionSuccessCounter.add(1, attrs);
  } else {
    instruments.actionFailureCounter.add(1, attrs);
    instruments.errorCounter.add(1, attrs);
  }

  if (input.executionMode === 'fallback') {
    instruments.fallbackCounter.add(1, attrs);
  }

  if (input.durationMs && input.durationMs > 0) {
    instruments.actionDurationHistogram.record(input.durationMs / 1_000, attrs);
  }

  if (input.costSpend && input.costSpend > 0) {
    instruments.costSpendHistogram.record(input.costSpend, attrs);
  }

  const window = ensureScopeWindow(input);
  window.actions += 1;
  if (input.success) {
    window.successfulActions += 1;
  }
  if (input.executionMode === 'fallback') {
    window.fallbackActions += 1;
  }
  if (!input.success || input.error) {
    window.errors += 1;
  }

  updateThrottleState(window);
}

export function recordCycleExecution(input: CycleExecutionMetricInput): void {
  const instruments = ensureInstruments();
  const attrs = toTelemetryAttributes(input);

  instruments.cycleDurationHistogram.record(input.durationMs / 1_000, attrs);
  instruments.costSpendHistogram.record(Math.max(input.costSpend, 0), attrs);

  const window = ensureScopeWindow(input);
  window.cycles += 1;
  window.cycleDurationMsTotal += Math.max(input.durationMs, 0);
  window.spendTotal += Math.max(input.costSpend, 0);
  window.errors += Math.max(input.errors ?? 0, 0);

  updateThrottleState(window);
}

export function recordQueueMetric(input: QueueMetricInput): void {
  const instruments = ensureInstruments();
  const attrs: Attributes = {
    ...toTelemetryAttributes(input),
    queue_name: input.queueName
  };

  if (typeof input.attemptsMade === 'number') {
    attrs.attempts_made = input.attemptsMade;
  }

  if (input.event === 'queued') {
    instruments.queueQueuedCounter.add(1, attrs);
  } else if (input.event === 'completed') {
    instruments.queueCompletedCounter.add(1, attrs);
  } else if (input.event === 'failed') {
    instruments.queueFailedCounter.add(1, attrs);
  } else {
    instruments.queueStalledCounter.add(1, attrs);
  }

  if (input.durationMs && input.durationMs > 0) {
    instruments.actionDurationHistogram.record(input.durationMs / 1_000, attrs);
  }
}

export function recordKnowledgeGraphWrite(input: {
  tenantId?: string;
  workspaceId?: string;
  agentId?: string;
  objectiveId?: string;
  actionType: string;
  success: boolean;
  error?: string;
}): void {
  const instruments = ensureInstruments();
  const attrs = toTelemetryAttributes({
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    agentId: input.agentId,
    objectiveId: input.objectiveId,
    actionType: input.actionType,
    executionMode: 'real'
  });

  instruments.knowledgeGraphWriteCounter.add(1, attrs);
  if (!input.success || input.error) {
    instruments.knowledgeGraphWriteErrorCounter.add(1, attrs);
    instruments.errorCounter.add(1, attrs);
  }
}

export function getSloSnapshot(scope: {
  tenantId: string;
  workspaceId: string;
}): SloSnapshot {
  const window = ensureScopeWindow(scope);
  return computeSlo(window);
}

export function listSloSnapshots(scope?: {
  tenantId?: string;
  workspaceId?: string;
}): SloSnapshot[] {
  const snapshots: SloSnapshot[] = [];

  for (const window of scopeWindows.values()) {
    if (scope?.tenantId && window.tenantId !== scope.tenantId) {
      continue;
    }

    if (scope?.workspaceId && window.workspaceId !== scope.workspaceId) {
      continue;
    }

    snapshots.push(computeSlo(window));
  }

  return snapshots;
}

export function getAutonomyThrottleState(scope: {
  tenantId: string;
  workspaceId: string;
}): AutonomyThrottleState {
  const key = scopeKey(scope);
  const existing = throttleStateByScope.get(key);
  if (existing) {
    return existing;
  }

  const window = ensureScopeWindow(scope);
  return updateThrottleState(window);
}

export function shouldPauseNonCriticalAgent(input: {
  tenantId: string;
  workspaceId: string;
  agentId: string;
  isCriticalAgent: boolean;
}): {
  paused: boolean;
  reason: string;
  throttle: AutonomyThrottleState;
} {
  const throttle = getAutonomyThrottleState({
    tenantId: input.tenantId,
    workspaceId: input.workspaceId
  });

  if (!throttle.pauseNonCriticalAgents || input.isCriticalAgent) {
    return {
      paused: false,
      reason: 'Auto-throttle inactive for this agent',
      throttle
    };
  }

  return {
    paused: true,
    reason: `Non-critical agent paused by observability guard (${throttle.reason})`,
    throttle
  };
}

export function resetObservabilityForTests(): void {
  scopeWindows.clear();
  throttleStateByScope.clear();
}
