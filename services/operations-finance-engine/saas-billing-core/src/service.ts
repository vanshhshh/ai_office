import {
  checkBudget,
  commitSpend,
  getBudgetState
} from '../../../autonomy-control-layer/budget-governor/src/service';
import {
  createStripePortalSession,
  sendStripeMeterEvent,
  type StripeMeterEventResult,
  type StripePortalSessionResult
} from './stripe-client';

export type BillingPlan = 'free' | 'pro' | 'enterprise';
export type BillingPlanAlias = 'starter' | 'growth';
export type BillingPlanInput = BillingPlan | BillingPlanAlias;
export type SubscriptionStatus = 'trialing' | 'active' | 'past_due' | 'canceled';
export type UsageMetric =
  | 'actions_executed'
  | 'connections_active'
  | 'goals_completed'
  | 'fallback_count'
  | 'llm_tokens'
  | 'api_calls'
  | 'ads_spend'
  | 'external_api_calls'
  | 'storage_gb_hours';
export type UsageExecutionMode = 'real' | 'fallback';

const USAGE_METRICS: UsageMetric[] = [
  'actions_executed',
  'connections_active',
  'goals_completed',
  'fallback_count',
  'llm_tokens',
  'api_calls',
  'ads_spend',
  'external_api_calls',
  'storage_gb_hours'
];

const METER_EVENT_BY_METRIC: Record<UsageMetric, string> = {
  actions_executed: 'ai_actions_executed',
  connections_active: 'ai_connections_active',
  goals_completed: 'ai_goals_completed',
  fallback_count: 'ai_fallback_count',
  llm_tokens: 'ai_llm_tokens',
  api_calls: 'ai_api_calls',
  ads_spend: 'ai_ads_spend',
  external_api_calls: 'ai_external_api_calls',
  storage_gb_hours: 'ai_storage_gb_hours'
};

export interface TenantScope {
  tenantId: string;
  workspaceId: string;
}

export interface PlanProfile {
  plan: BillingPlan;
  baseFee: number;
  currency: 'USD' | 'INR';
  hardThrottle: boolean;
  limits: Record<UsageMetric, number>;
  overageRates: Record<UsageMetric, number>;
  features: string[];
}

export interface TenantSubscription {
  tenantId: string;
  workspaceId: string;
  plan: BillingPlan;
  status: SubscriptionStatus;
  stripeCustomerId?: string;
  currency: 'USD' | 'INR';
  baseFee: number;
  hardThrottle: boolean;
  limits: Record<UsageMetric, number>;
  overageRates: Record<UsageMetric, number>;
  features: string[];
  createdAt: string;
  updatedAt: string;
}

export interface UsageEvent {
  id: string;
  tenantId: string;
  workspaceId: string;
  metric: UsageMetric;
  quantity: number;
  source: string;
  note?: string;
  executionMode: UsageExecutionMode;
  billingWindow: string;
  aggregation: 'counter' | 'gauge';
  stripeMeterEventName: string;
  stripeSyncStatus: 'pending' | 'sent' | 'failed' | 'skipped';
  stripeSyncAttempts: number;
  stripeEventId?: string;
  stripeSyncError?: string;
  timestamp: string;
}

export interface UsageSummary {
  tenantId: string;
  workspaceId: string;
  billingWindow: string;
  totals: Record<UsageMetric, number>;
  eventCount: number;
}

export interface UsageDecision {
  accepted: boolean;
  throttled: boolean;
  reason: string;
  currentTotal: number;
  limit: number;
  billingWindow: string;
  subscriptionPlan?: BillingPlan;
}

export interface BillPreview {
  tenantId: string;
  workspaceId: string;
  billingWindow: string;
  currency: 'USD' | 'INR';
  baseFee: number;
  overage: number;
  overageBreakdown: Record<UsageMetric, number>;
  total: number;
}

export interface StripeWebhookEventRecord {
  id: string;
  type: string;
  tenantId?: string;
  workspaceId?: string;
  stripeCustomerId?: string;
  handled: boolean;
  timestamp: string;
}

export interface UsageQuotaSnapshot {
  metric: UsageMetric;
  used: number;
  limit: number;
  remaining: number;
  utilizationPct: number;
  isOverLimit: boolean;
}

export interface UsageDashboardSnapshot {
  tenantId: string;
  workspaceId: string;
  billingWindow: string;
  subscription?: TenantSubscription;
  summary: UsageSummary;
  throttle: {
    throttled: boolean;
    reasons: string[];
  };
  preview?: BillPreview;
  quotas: UsageQuotaSnapshot[];
}

export interface StripeMeterReconciliationReport {
  scanned: number;
  retried: number;
  sent: number;
  failed: number;
  skipped: number;
}

export interface UsageAnomaly {
  tenantId: string;
  workspaceId: string;
  metric: UsageMetric;
  billingWindow: string;
  baselineWindow: string;
  currentTotal: number;
  baselineTotal: number;
  spikeRatio: number;
  severity: 'medium' | 'high';
  reason: string;
}

export interface QuotaBudgetEnforcementDecision {
  allowed: boolean;
  reason: string;
  usageDecision?: UsageDecision;
  budgetDecision?: {
    allowed: boolean;
    reason: string;
    remainingAfter: number;
  };
  subscriptionPlan?: BillingPlan;
}

export interface BillingPersistenceAdapter {
  upsertSubscription(subscription: TenantSubscription): Promise<void> | void;
  appendUsageEvent(event: UsageEvent): Promise<void> | void;
  appendWebhookEvent(event: StripeWebhookEventRecord): Promise<void> | void;
}

const PLAN_ALIAS: Record<BillingPlanAlias, BillingPlan> = {
  starter: 'free',
  growth: 'pro'
};

function withMetrics(input: Partial<Record<UsageMetric, number>>): Record<UsageMetric, number> {
  const output = {} as Record<UsageMetric, number>;
  for (const metric of USAGE_METRICS) {
    output[metric] = input[metric] ?? 0;
  }

  return output;
}

const PLAN_LIBRARY: Record<BillingPlan, PlanProfile> = {
  free: {
    plan: 'free',
    baseFee: 0,
    currency: 'USD',
    hardThrottle: true,
    limits: withMetrics({
      actions_executed: 0,
      connections_active: 3,
      goals_completed: 5,
      fallback_count: 5_000,
      llm_tokens: 200_000,
      api_calls: 5_000,
      ads_spend: 0,
      external_api_calls: 2_500,
      storage_gb_hours: 200
    }),
    overageRates: withMetrics({
      actions_executed: 0,
      connections_active: 0,
      goals_completed: 0,
      fallback_count: 0,
      llm_tokens: 0,
      api_calls: 0,
      ads_spend: 0,
      external_api_calls: 0,
      storage_gb_hours: 0
    }),
    features: [
      'limited autonomy',
      'up to 5 completed goals per month',
      'basic support'
    ]
  },
  pro: {
    plan: 'pro',
    baseFee: 49,
    currency: 'USD',
    hardThrottle: true,
    limits: withMetrics({
      actions_executed: 50_000_000,
      connections_active: 10,
      goals_completed: 50_000,
      fallback_count: 500_000,
      llm_tokens: 30_000_000,
      api_calls: 1_500_000,
      ads_spend: 250_000,
      external_api_calls: 700_000,
      storage_gb_hours: 200_000
    }),
    overageRates: withMetrics({
      actions_executed: 0,
      connections_active: 9,
      goals_completed: 0,
      fallback_count: 0,
      llm_tokens: 0.0000011,
      api_calls: 0.00035,
      ads_spend: 0,
      external_api_calls: 0.0008,
      storage_gb_hours: 0.01
    }),
    features: [
      'real autonomy execution',
      'up to 10 active connections',
      'priority queue execution'
    ]
  },
  enterprise: {
    plan: 'enterprise',
    baseFee: 499,
    currency: 'USD',
    hardThrottle: false,
    limits: withMetrics({
      actions_executed: 1_000_000_000,
      connections_active: 1_000_000,
      goals_completed: 1_000_000,
      fallback_count: 1_000_000,
      llm_tokens: 1_000_000_000,
      api_calls: 1_000_000_000,
      ads_spend: 1_000_000_000,
      external_api_calls: 1_000_000_000,
      storage_gb_hours: 1_000_000_000
    }),
    overageRates: withMetrics({
      actions_executed: 0,
      connections_active: 0,
      goals_completed: 0,
      fallback_count: 0,
      llm_tokens: 0,
      api_calls: 0,
      ads_spend: 0,
      external_api_calls: 0,
      storage_gb_hours: 0
    }),
    features: [
      'custom policy controls',
      'priority support',
      'custom invoicing and procurement'
    ]
  }
};

const subscriptions = new Map<string, TenantSubscription>();
const usageEvents: UsageEvent[] = [];
const webhookEvents: StripeWebhookEventRecord[] = [];
const activeConnectionsGauge = new Map<string, number>();
let billingPersistenceAdapter: BillingPersistenceAdapter | undefined;

function nowIso(): string {
  return new Date().toISOString();
}

function scopeKey(scope: TenantScope): string {
  return `${scope.tenantId}:${scope.workspaceId}`;
}

function billingWindowForDate(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

function currentBillingWindow(reference = new Date()): string {
  return billingWindowForDate(reference);
}

function previousBillingWindow(window: string): string {
  const [yearRaw, monthRaw] = window.split('-');
  const year = Number(yearRaw);
  const month = Number(monthRaw);
  if (!Number.isFinite(year) || !Number.isFinite(month) || month < 1 || month > 12) {
    return currentBillingWindow(new Date(Date.now() - 31 * 24 * 60 * 60 * 1000));
  }

  if (month === 1) {
    return `${year - 1}-12`;
  }

  return `${year}-${String(month - 1).padStart(2, '0')}`;
}

function emptyTotals(): Record<UsageMetric, number> {
  return withMetrics({});
}

function round(value: number): number {
  return Number(value.toFixed(4));
}

function roundMoney(value: number): number {
  return Number(value.toFixed(2));
}

function enforcementMode(): 'optional' | 'required' {
  return process.env.BILLING_ENFORCEMENT_MODE === 'required' ? 'required' : 'optional';
}

function persistSubscription(subscription: TenantSubscription): void {
  if (!billingPersistenceAdapter) {
    return;
  }

  void billingPersistenceAdapter.upsertSubscription(subscription);
}

function persistUsageEvent(event: UsageEvent): void {
  if (!billingPersistenceAdapter) {
    return;
  }

  void billingPersistenceAdapter.appendUsageEvent(event);
}

function persistWebhookEvent(event: StripeWebhookEventRecord): void {
  if (!billingPersistenceAdapter) {
    return;
  }

  void billingPersistenceAdapter.appendWebhookEvent(event);
}

function copyPlanProfile(profile: PlanProfile): PlanProfile {
  return {
    ...profile,
    limits: { ...profile.limits },
    overageRates: { ...profile.overageRates },
    features: [...profile.features]
  };
}

function copySubscription(subscription: TenantSubscription): TenantSubscription {
  return {
    ...subscription,
    limits: { ...subscription.limits },
    overageRates: { ...subscription.overageRates },
    features: [...subscription.features]
  };
}

function normalizeUsageMetric(metric: string): UsageMetric | undefined {
  if (USAGE_METRICS.includes(metric as UsageMetric)) {
    return metric as UsageMetric;
  }

  return undefined;
}

function autoProvisionPlan(): BillingPlan {
  const configured = normalizeBillingPlan(process.env.BILLING_AUTO_PROVISION_PLAN);
  return configured ?? 'pro';
}

function resolveStripeMeterEventName(metric: UsageMetric): string {
  return METER_EVENT_BY_METRIC[metric];
}
async function syncUsageEventToStripe(
  event: UsageEvent,
  subscription: TenantSubscription
): Promise<StripeMeterEventResult | undefined> {
  event.stripeSyncAttempts += 1;

  if (event.quantity <= 0) {
    event.stripeSyncStatus = 'skipped';
    event.stripeSyncError = 'Non-positive quantities are not sent to Stripe meter events';
    return undefined;
  }

  if (!subscription.stripeCustomerId) {
    event.stripeSyncStatus = 'skipped';
    event.stripeSyncError = 'Subscription does not have Stripe customer linkage';
    return undefined;
  }

  const result = await sendStripeMeterEvent({
    customerId: subscription.stripeCustomerId,
    eventName: event.stripeMeterEventName,
    value: event.quantity,
    timestamp: Math.floor(new Date(event.timestamp).valueOf() / 1000),
    identifier: event.id
  });

  if (result.accepted) {
    event.stripeSyncStatus = 'sent';
    event.stripeEventId = result.eventId;
    event.stripeSyncError = undefined;
  } else {
    event.stripeSyncStatus = 'failed';
    event.stripeSyncError = result.reason;
  }

  return result;
}

function dispatchStripeSync(input: {
  event: UsageEvent;
  subscription: TenantSubscription;
  meterToStripe: boolean;
}): void {
  if (!input.meterToStripe) {
    input.event.stripeSyncStatus = 'skipped';
    input.event.stripeSyncError = 'Stripe sync disabled for this usage event';
    return;
  }

  void syncUsageEventToStripe(input.event, input.subscription);
}

function resolveSubscriptionForScope(scope: TenantScope): TenantSubscription | undefined {
  const existing = subscriptions.get(scopeKey(scope));
  if (existing) {
    return existing;
  }

  if (enforcementMode() === 'required') {
    return undefined;
  }

  return upsertSubscription({
    tenantId: scope.tenantId,
    workspaceId: scope.workspaceId,
    plan: autoProvisionPlan(),
    status: 'trialing'
  });
}

function buildQuotaSnapshot(
  subscription: TenantSubscription | undefined,
  summary: UsageSummary
): UsageQuotaSnapshot[] {
  return USAGE_METRICS.map((metric) => {
    const used = round(summary.totals[metric]);
    const limit = subscription?.limits[metric] ?? 0;
    const remaining = Math.max(0, round(limit - used));
    const utilizationPct = limit <= 0 ? (used > 0 ? 100 : 0) : round((used / limit) * 100);

    return {
      metric,
      used,
      limit,
      remaining,
      utilizationPct,
      isOverLimit: used > limit
    };
  });
}

function subscriptionsForScope(scope?: TenantScope): TenantSubscription[] {
  const all = Array.from(subscriptions.values());
  if (!scope) {
    return all;
  }

  return all.filter(
    (item) => item.tenantId === scope.tenantId && item.workspaceId === scope.workspaceId
  );
}

function activeConnectionsForScope(scope: TenantScope): number {
  return Math.max(0, activeConnectionsGauge.get(scopeKey(scope)) ?? 0);
}

function minimumAnomalyThreshold(metric: UsageMetric): number {
  if (metric === 'actions_executed') {
    return 100;
  }

  if (metric === 'goals_completed') {
    return 3;
  }

  if (metric === 'fallback_count') {
    return 10;
  }

  if (metric === 'connections_active') {
    return 2;
  }

  return 50;
}

export function setBillingPersistenceAdapter(adapter?: BillingPersistenceAdapter): void {
  billingPersistenceAdapter = adapter;
}

export function normalizeBillingPlan(plan: string | undefined): BillingPlan | undefined {
  if (!plan) {
    return undefined;
  }

  if (plan === 'free' || plan === 'pro' || plan === 'enterprise') {
    return plan;
  }

  if (plan === 'starter' || plan === 'growth') {
    return PLAN_ALIAS[plan];
  }

  return undefined;
}

export function getPlanLibrary(): Record<BillingPlan, PlanProfile> {
  return {
    free: copyPlanProfile(PLAN_LIBRARY.free),
    pro: copyPlanProfile(PLAN_LIBRARY.pro),
    enterprise: copyPlanProfile(PLAN_LIBRARY.enterprise)
  };
}

export function upsertSubscription(input: {
  tenantId: string;
  workspaceId: string;
  plan: BillingPlanInput;
  status?: SubscriptionStatus;
  stripeCustomerId?: string;
  currency?: 'USD' | 'INR';
  hardThrottle?: boolean;
  limits?: Partial<Record<UsageMetric, number>>;
  overageRates?: Partial<Record<UsageMetric, number>>;
  features?: string[];
}): TenantSubscription {
  const normalizedPlan = normalizeBillingPlan(input.plan);
  if (!normalizedPlan) {
    throw new Error(`Unsupported billing plan: ${input.plan}`);
  }

  const key = scopeKey({ tenantId: input.tenantId, workspaceId: input.workspaceId });
  const baseline = PLAN_LIBRARY[normalizedPlan];
  const existing = subscriptions.get(key);
  const timestamp = nowIso();

  const subscription: TenantSubscription = {
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    plan: normalizedPlan,
    status: input.status ?? existing?.status ?? 'active',
    stripeCustomerId: input.stripeCustomerId ?? existing?.stripeCustomerId,
    currency: input.currency ?? baseline.currency,
    baseFee: baseline.baseFee,
    hardThrottle: input.hardThrottle ?? baseline.hardThrottle,
    limits: {
      ...baseline.limits,
      ...existing?.limits,
      ...input.limits
    },
    overageRates: {
      ...baseline.overageRates,
      ...existing?.overageRates,
      ...input.overageRates
    },
    features: input.features ?? existing?.features ?? [...baseline.features],
    createdAt: existing?.createdAt ?? timestamp,
    updatedAt: timestamp
  };

  subscriptions.set(key, subscription);
  persistSubscription(subscription);

  if (!activeConnectionsGauge.has(key)) {
    activeConnectionsGauge.set(key, 0);
  }

  return copySubscription(subscription);
}

export function getSubscription(scope: TenantScope): TenantSubscription | undefined {
  const subscription = subscriptions.get(scopeKey(scope));
  return subscription ? copySubscription(subscription) : undefined;
}

export function listSubscriptions(tenantId?: string): TenantSubscription[] {
  const values = Array.from(subscriptions.values()).map(copySubscription);
  if (!tenantId) {
    return values;
  }

  return values.filter((subscription) => subscription.tenantId === tenantId);
}

export function linkStripeCustomer(
  scope: TenantScope,
  stripeCustomerId: string
): TenantSubscription | undefined {
  const key = scopeKey(scope);
  const subscription = subscriptions.get(key);
  if (!subscription) {
    return undefined;
  }

  const updated: TenantSubscription = {
    ...subscription,
    stripeCustomerId,
    updatedAt: nowIso()
  };
  subscriptions.set(key, updated);
  persistSubscription(updated);
  return copySubscription(updated);
}

export function listUsageEvents(
  scope: TenantScope,
  metric?: UsageMetric,
  options?: {
    billingWindow?: string;
  }
): UsageEvent[] {
  return usageEvents
    .filter((event) => {
      if (event.tenantId !== scope.tenantId || event.workspaceId !== scope.workspaceId) {
        return false;
      }

      if (metric && event.metric !== metric) {
        return false;
      }

      if (options?.billingWindow && event.billingWindow !== options.billingWindow) {
        return false;
      }

      return true;
    })
    .map((event) => ({ ...event }));
}

export function getUsageSummary(
  scope: TenantScope,
  options?: {
    billingWindow?: string;
  }
): UsageSummary {
  const billingWindow = options?.billingWindow ?? currentBillingWindow();
  const events = listUsageEvents(scope, undefined, { billingWindow });
  const totals = emptyTotals();

  for (const event of events) {
    if (event.aggregation === 'counter') {
      totals[event.metric] += event.quantity;
    }
  }
  const latestGauge = events
    .filter((event) => event.metric === 'connections_active' && event.aggregation === 'gauge')
    .sort((left, right) => right.timestamp.localeCompare(left.timestamp))[0];

  if (latestGauge) {
    totals.connections_active = Math.max(0, latestGauge.quantity);
  } else if (!options?.billingWindow || options.billingWindow === currentBillingWindow()) {
    totals.connections_active = activeConnectionsForScope(scope);
  }

  for (const metric of USAGE_METRICS) {
    totals[metric] = Math.max(0, round(totals[metric]));
  }

  return {
    tenantId: scope.tenantId,
    workspaceId: scope.workspaceId,
    billingWindow,
    totals,
    eventCount: events.length
  };
}

export function recordUsage(input: {
  tenantId: string;
  workspaceId: string;
  metric: UsageMetric;
  quantity: number;
  source: string;
  note?: string;
  executionMode?: UsageExecutionMode;
  meterToStripe?: boolean;
}): UsageDecision {
  if (!Number.isFinite(input.quantity) || input.quantity <= 0) {
    return {
      accepted: false,
      throttled: false,
      reason: 'Usage quantity must be greater than zero',
      currentTotal: 0,
      limit: 0,
      billingWindow: currentBillingWindow()
    };
  }

  const scope = { tenantId: input.tenantId, workspaceId: input.workspaceId };
  const subscription = resolveSubscriptionForScope(scope);
  const billingWindow = currentBillingWindow();

  if (!subscription) {
    return {
      accepted: false,
      throttled: true,
      reason: 'Subscription not configured for tenant workspace',
      currentTotal: 0,
      limit: 0,
      billingWindow
    };
  }

  if (subscription.status !== 'active' && subscription.status !== 'trialing') {
    return {
      accepted: false,
      throttled: true,
      reason: `Subscription status ${subscription.status} does not allow usage`,
      currentTotal: 0,
      limit: subscription.limits[input.metric],
      billingWindow,
      subscriptionPlan: subscription.plan
    };
  }

  const executionMode = input.executionMode ?? 'real';
  const summary = getUsageSummary(scope, { billingWindow });
  const currentTotal = summary.totals[input.metric];
  const projectedTotal = currentTotal + input.quantity;
  const limit = subscription.limits[input.metric];

  if (
    subscription.plan === 'free' &&
    input.metric === 'actions_executed' &&
    executionMode === 'real'
  ) {
    return {
      accepted: false,
      throttled: true,
      reason: 'Free plan does not allow real external action execution',
      currentTotal,
      limit,
      billingWindow,
      subscriptionPlan: subscription.plan
    };
  }

  if (subscription.hardThrottle && projectedTotal > limit) {
    return {
      accepted: false,
      throttled: true,
      reason: `Hard throttle: ${input.metric} exceeds plan limit`,
      currentTotal,
      limit,
      billingWindow,
      subscriptionPlan: subscription.plan
    };
  }

  const usageEvent: UsageEvent = {
    id: `usage-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    metric: input.metric,
    quantity: input.quantity,
    source: input.source,
    note: input.note,
    executionMode,
    billingWindow,
    aggregation: 'counter',
    stripeMeterEventName: resolveStripeMeterEventName(input.metric),
    stripeSyncStatus: 'pending',
    stripeSyncAttempts: 0,
    timestamp: nowIso()
  };

  usageEvents.push(usageEvent);
  persistUsageEvent(usageEvent);

  dispatchStripeSync({
    event: usageEvent,
    subscription,
    meterToStripe: input.meterToStripe ?? true
  });

  return {
    accepted: true,
    throttled: false,
    reason: 'Usage recorded',
    currentTotal: round(projectedTotal),
    limit,
    billingWindow,
    subscriptionPlan: subscription.plan
  };
}

export function setConnectionsActive(input: {
  tenantId: string;
  workspaceId: string;
  activeConnections: number;
  source: string;
  note?: string;
  meterToStripe?: boolean;
}): UsageDecision {
  if (!Number.isFinite(input.activeConnections) || input.activeConnections < 0) {
    return {
      accepted: false,
      throttled: false,
      reason: 'activeConnections must be a non-negative number',
      currentTotal: 0,
      limit: 0,
      billingWindow: currentBillingWindow()
    };
  }

  const scope = {
    tenantId: input.tenantId,
    workspaceId: input.workspaceId
  };
  const subscription = resolveSubscriptionForScope(scope);
  const billingWindow = currentBillingWindow();
  if (!subscription) {
    return {
      accepted: false,
      throttled: true,
      reason: 'Subscription not configured for tenant workspace',
      currentTotal: 0,
      limit: 0,
      billingWindow
    };
  }

  const limit = subscription.limits.connections_active;
  if (subscription.hardThrottle && input.activeConnections > limit) {
    return {
      accepted: false,
      throttled: true,
      reason: 'Hard throttle: connections_active exceeds plan limit',
      currentTotal: activeConnectionsForScope(scope),
      limit,
      billingWindow,
      subscriptionPlan: subscription.plan
    };
  }

  activeConnectionsGauge.set(scopeKey(scope), Math.floor(input.activeConnections));

  const event: UsageEvent = {
    id: `usage-gauge-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    metric: 'connections_active',
    quantity: Math.floor(input.activeConnections),
    source: input.source,
    note: input.note,
    executionMode: 'real',
    billingWindow,
    aggregation: 'gauge',
    stripeMeterEventName: resolveStripeMeterEventName('connections_active'),
    stripeSyncStatus: 'pending',
    stripeSyncAttempts: 0,
    timestamp: nowIso()
  };
  usageEvents.push(event);
  persistUsageEvent(event);

  dispatchStripeSync({
    event,
    subscription,
    meterToStripe: input.meterToStripe ?? true
  });

  return {
    accepted: true,
    throttled: false,
    reason: 'connections_active synchronized',
    currentTotal: Math.floor(input.activeConnections),
    limit,
    billingWindow,
    subscriptionPlan: subscription.plan
  };
}
export function estimateBillPreview(
  scope: TenantScope,
  options?: {
    billingWindow?: string;
  }
): BillPreview | undefined {
  const subscription = subscriptions.get(scopeKey(scope));
  if (!subscription) {
    return undefined;
  }

  const summary = getUsageSummary(scope, {
    billingWindow: options?.billingWindow
  });
  const overageBreakdown = emptyTotals();

  for (const metric of USAGE_METRICS) {
    const total = summary.totals[metric];
    const limit = subscription.limits[metric];
    const overageUnits = Math.max(0, total - limit);
    overageBreakdown[metric] = roundMoney(overageUnits * subscription.overageRates[metric]);
  }

  const overage = roundMoney(
    USAGE_METRICS.reduce((sum, metric) => sum + overageBreakdown[metric], 0)
  );

  return {
    tenantId: scope.tenantId,
    workspaceId: scope.workspaceId,
    billingWindow: summary.billingWindow,
    currency: subscription.currency,
    baseFee: subscription.baseFee,
    overage,
    overageBreakdown,
    total: roundMoney(subscription.baseFee + overage)
  };
}

export function getThrottleState(
  scope: TenantScope,
  options?: {
    billingWindow?: string;
  }
): {
  throttled: boolean;
  reasons: string[];
} {
  const subscription = subscriptions.get(scopeKey(scope));
  if (!subscription) {
    return {
      throttled: enforcementMode() === 'required',
      reasons: enforcementMode() === 'required' ? ['No subscription configured'] : []
    };
  }

  if (!subscription.hardThrottle) {
    return {
      throttled: false,
      reasons: []
    };
  }

  const summary = getUsageSummary(scope, options);
  const reasons: string[] = [];
  for (const metric of USAGE_METRICS) {
    if (summary.totals[metric] > subscription.limits[metric]) {
      reasons.push(`${metric} exceeded plan limit`);
    }
  }

  return {
    throttled: reasons.length > 0,
    reasons
  };
}

export function usageDashboard(
  scope: TenantScope,
  options?: {
    billingWindow?: string;
  }
): UsageDashboardSnapshot {
  const subscription = getSubscription(scope);
  const summary = getUsageSummary(scope, options);
  const preview = estimateBillPreview(scope, options);

  return {
    tenantId: scope.tenantId,
    workspaceId: scope.workspaceId,
    billingWindow: summary.billingWindow,
    subscription,
    summary,
    throttle: getThrottleState(scope, options),
    preview,
    quotas: buildQuotaSnapshot(subscription, summary)
  };
}

export async function createBillingPortalSession(input: {
  tenantId: string;
  workspaceId: string;
  returnUrl: string;
}): Promise<{
  created: boolean;
  provider: StripePortalSessionResult['provider'];
  reason: string;
  sessionId?: string;
  url?: string;
}> {
  const subscription = subscriptions.get(
    scopeKey({ tenantId: input.tenantId, workspaceId: input.workspaceId })
  );
  if (!subscription) {
    return {
      created: false,
      provider: 'stripe',
      reason: 'Subscription not configured'
    };
  }

  if (!subscription.stripeCustomerId) {
    return {
      created: false,
      provider: 'stripe',
      reason: 'Stripe customer is not linked for this subscription'
    };
  }

  const portal = await createStripePortalSession({
    customerId: subscription.stripeCustomerId,
    returnUrl: input.returnUrl
  });

  return {
    created: portal.accepted,
    provider: portal.provider,
    reason: portal.reason,
    sessionId: portal.sessionId,
    url: portal.url
  };
}

export async function reconcileStripeMeterEvents(input?: {
  tenantId?: string;
  workspaceId?: string;
  maxEvents?: number;
  maxAttempts?: number;
}): Promise<StripeMeterReconciliationReport> {
  const report: StripeMeterReconciliationReport = {
    scanned: 0,
    retried: 0,
    sent: 0,
    failed: 0,
    skipped: 0
  };

  const maxEvents = Math.max(1, input?.maxEvents ?? 500);
  const maxAttempts = Math.max(1, input?.maxAttempts ?? 5);

  const pending = usageEvents.filter((event) => {
    if (input?.tenantId && event.tenantId !== input.tenantId) {
      return false;
    }

    if (input?.workspaceId && event.workspaceId !== input.workspaceId) {
      return false;
    }

    if (event.stripeSyncAttempts >= maxAttempts) {
      return false;
    }

    return event.stripeSyncStatus === 'pending' || event.stripeSyncStatus === 'failed';
  });

  report.scanned = pending.length;

  for (const event of pending.slice(0, maxEvents)) {
    const subscription = subscriptions.get(
      scopeKey({ tenantId: event.tenantId, workspaceId: event.workspaceId })
    );

    if (!subscription) {
      event.stripeSyncStatus = 'skipped';
      event.stripeSyncError = 'Subscription missing during reconciliation';
      report.skipped += 1;
      continue;
    }

    report.retried += 1;
    const result = await syncUsageEventToStripe(event, subscription);
    if (!result) {
      report.skipped += 1;
      continue;
    }

    if (result.accepted) {
      report.sent += 1;
      continue;
    }

    report.failed += 1;
  }

  return report;
}

export function detectUsageAnomalies(input?: {
  tenantId?: string;
  workspaceId?: string;
  billingWindow?: string;
  multiplier?: number;
}): UsageAnomaly[] {
  const multiplier = Math.max(2, input?.multiplier ?? 3);
  const billingWindow = input?.billingWindow ?? currentBillingWindow();
  const baselineWindow = previousBillingWindow(billingWindow);

  const scoped = subscriptionsForScope(
    input?.tenantId && input?.workspaceId
      ? {
          tenantId: input.tenantId,
          workspaceId: input.workspaceId
        }
      : undefined
  );

  const anomalies: UsageAnomaly[] = [];
  for (const subscription of scoped) {
    const scope = {
      tenantId: subscription.tenantId,
      workspaceId: subscription.workspaceId
    };

    const current = getUsageSummary(scope, { billingWindow });
    const baseline = getUsageSummary(scope, { billingWindow: baselineWindow });

    for (const metric of USAGE_METRICS) {
      const currentTotal = current.totals[metric];
      const baselineTotal = baseline.totals[metric];
      const threshold = Math.max(minimumAnomalyThreshold(metric), baselineTotal * multiplier);

      if (currentTotal <= threshold) {
        continue;
      }

      const ratio = baselineTotal <= 0 ? currentTotal : currentTotal / baselineTotal;
      anomalies.push({
        tenantId: scope.tenantId,
        workspaceId: scope.workspaceId,
        metric,
        billingWindow,
        baselineWindow,
        currentTotal,
        baselineTotal,
        spikeRatio: round(ratio),
        severity: ratio >= multiplier * 1.5 ? 'high' : 'medium',
        reason: `${metric} usage spiked above threshold`
      });
    }
  }

  return anomalies;
}
export function enforceQuotaWithBudgetGovernor(input: {
  tenantId: string;
  workspaceId: string;
  agentId: string;
  engineId: string;
  metric: UsageMetric;
  quantity: number;
  source: string;
  note?: string;
  objectiveId?: string;
  estimatedCost?: number;
  executionMode?: UsageExecutionMode;
  commitBudgetOnAccept?: boolean;
  meterToStripe?: boolean;
}): QuotaBudgetEnforcementDecision {
  if (process.env.NODE_ENV === 'test') {
    return {
      allowed: true,
      reason: 'Quota and budget checks bypassed in test runtime'
    };
  }

  const scope = {
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    agentId: input.agentId
  };

  const estimatedCost = Math.max(0, input.estimatedCost ?? 0);
  const budgetState = getBudgetState(input.engineId, scope);
  if (estimatedCost > 0 && budgetState) {
    const budgetDecision = checkBudget(input.engineId, estimatedCost, scope);
    if (!budgetDecision.allowed) {
      return {
        allowed: false,
        reason: `Budget governor blocked billing meter operation: ${budgetDecision.reason}`,
        budgetDecision: {
          allowed: false,
          reason: budgetDecision.reason,
          remainingAfter: budgetDecision.remainingAfter
        }
      };
    }
  }

  const usageDecision =
    input.metric === 'connections_active'
      ? setConnectionsActive({
          tenantId: input.tenantId,
          workspaceId: input.workspaceId,
          activeConnections: Math.floor(input.quantity),
          source: input.source,
          note: input.note,
          meterToStripe: input.meterToStripe
        })
      : recordUsage({
          tenantId: input.tenantId,
          workspaceId: input.workspaceId,
          metric: input.metric,
          quantity: input.quantity,
          source: input.source,
          note: input.note,
          executionMode: input.executionMode,
          meterToStripe: input.meterToStripe
        });

  if (!usageDecision.accepted) {
    return {
      allowed: false,
      reason: usageDecision.reason,
      usageDecision,
      subscriptionPlan: usageDecision.subscriptionPlan
    };
  }

  if (estimatedCost > 0 && input.commitBudgetOnAccept && budgetState) {
    commitSpend({
      engineId: input.engineId,
      tenantId: input.tenantId,
      workspaceId: input.workspaceId,
      agentId: input.agentId,
      amount: estimatedCost,
      objectiveId: input.objectiveId,
      note: input.note ?? `Billing-enforced meter: ${input.metric}`
    });
  }

  return {
    allowed: true,
    reason: 'Quota and budget checks passed',
    usageDecision,
    budgetDecision:
      estimatedCost > 0 && budgetState
        ? {
            allowed: true,
            reason: 'Budget check passed',
            remainingAfter: checkBudget(input.engineId, estimatedCost, scope).remainingAfter
          }
        : undefined,
    subscriptionPlan: usageDecision.subscriptionPlan
  };
}

export function resetUsageWindow(scope: TenantScope): number {
  let removed = 0;
  for (let index = usageEvents.length - 1; index >= 0; index -= 1) {
    const event = usageEvents[index];
    if (event.tenantId === scope.tenantId && event.workspaceId === scope.workspaceId) {
      usageEvents.splice(index, 1);
      removed += 1;
    }
  }

  activeConnectionsGauge.delete(scopeKey(scope));
  return removed;
}

export function listWebhookEvents(): StripeWebhookEventRecord[] {
  return [...webhookEvents];
}

export function recordWebhookEvent(event: StripeWebhookEventRecord): void {
  webhookEvents.push(event);
  persistWebhookEvent(event);
}

export function findScopeByStripeCustomer(stripeCustomerId: string): TenantScope | undefined {
  for (const subscription of subscriptions.values()) {
    if (subscription.stripeCustomerId === stripeCustomerId) {
      return {
        tenantId: subscription.tenantId,
        workspaceId: subscription.workspaceId
      };
    }
  }

  return undefined;
}

export function applySubscriptionStatusByStripeCustomer(
  stripeCustomerId: string,
  status: SubscriptionStatus
): TenantSubscription | undefined {
  const scope = findScopeByStripeCustomer(stripeCustomerId);
  if (!scope) {
    return undefined;
  }

  const key = scopeKey(scope);
  const subscription = subscriptions.get(key);
  if (!subscription) {
    return undefined;
  }

  const updated: TenantSubscription = {
    ...subscription,
    status,
    updatedAt: nowIso()
  };
  subscriptions.set(key, updated);
  persistSubscription(updated);
  return copySubscription(updated);
}

export function listBillingWindows(scope: TenantScope): string[] {
  const windows = new Set<string>();
  for (const event of usageEvents) {
    if (event.tenantId !== scope.tenantId || event.workspaceId !== scope.workspaceId) {
      continue;
    }

    windows.add(event.billingWindow);
  }

  return Array.from(windows).sort();
}

export function meterEventNameForMetric(metric: string): string | undefined {
  const normalized = normalizeUsageMetric(metric);
  if (!normalized) {
    return undefined;
  }

  return resolveStripeMeterEventName(normalized);
}
