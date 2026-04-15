import { randomUUID } from 'node:crypto';
import type { NextRequest } from 'next/server';
import {
  evaluateGatewayRequest,
  registerRoutePolicy
} from '../../../../services/infrastructure-core/api-gateway/src/service';
import { goalController } from '../../../../services/autonomy-control-layer/goal-objective-engine/src/controller';
import { budgetController } from '../../../../services/autonomy-control-layer/budget-governor/src/controller';
import { auditRiskController } from '../../../../services/governance-risk-engine/audit-risk-intelligence/src/controller';
import { saasBillingCoreController } from '../../../../services/operations-finance-engine/saas-billing-core/src/controller';
import type { TenantScope } from '../../../../packages/persistence-backplane/src/types';
import { createJwtToken, hashPassword, verifyPassword, verifyRequestClaims } from './auth';
import { listMarketplaceAgentCatalog, findMarketplaceAgent } from './agent-catalog';
import { scopedQuery, unsafeQuery } from './db';
import { initializeBackendRuntime } from './bootstrap';
import { getBackendEnv } from './env';
import type {
  AuditEventRecord,
  WorkspaceAgentRecord,
  WorkspaceBudgetRecord,
  WorkspaceGoalRecord
} from './contracts';

const DEFAULT_ROLES = [
  'workspace_admin',
  'workspace_operator',
  'workspace_viewer',
  'billing_admin',
  'security_admin'
] as const;

registerRoutePolicy({
  path: '/v1/workspace/status',
  methods: ['GET'],
  requiredRoles: ['workspace_viewer']
});
registerRoutePolicy({
  path: '/v1/workspace/agents',
  methods: ['GET', 'PATCH'],
  requiredRoles: ['workspace_operator']
});
registerRoutePolicy({
  path: '/v1/marketplace/selection',
  methods: ['GET', 'POST'],
  requiredRoles: ['workspace_operator']
});
registerRoutePolicy({
  path: '/v1/goals',
  methods: ['GET', 'POST', 'PATCH'],
  requiredRoles: ['workspace_operator']
});
registerRoutePolicy({
  path: '/v1/budgets',
  methods: ['GET', 'PATCH', 'POST'],
  requiredRoles: ['billing_admin']
});
registerRoutePolicy({
  path: '/v1/execution/jobs',
  methods: ['GET', 'POST'],
  requiredRoles: ['workspace_operator']
});

export class ApiError extends Error {
  readonly status: number;
  readonly details?: unknown;

  constructor(status: number, message: string, details?: unknown) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export type HttpMethod = 'GET' | 'POST' | 'PATCH' | 'DELETE';

export interface AuthContext {
  userId: string;
  email?: string;
  tenantId: string;
  workspaceId: string;
  roles: string[];
}

export interface WorkspaceStatus {
  tenantId: string;
  workspaceId: string;
  tenantName: string;
  workspaceName: string;
  planTier: string;
  autonomyMode: 'governed' | 'autonomous' | 'restricted';
  budgetState: 'healthy' | 'warning' | 'critical';
}

export function groupFromDepartment(department: string):
  | 'executive'
  | 'revenue'
  | 'marketing'
  | 'product'
  | 'creative'
  | 'ai-core'
  | 'operations'
  | 'industry'
  | 'governance'
  | 'infrastructure'
  | 'evolution'
  | 'autonomy' {
  switch (department) {
    case 'Executive Intelligence':
      return 'executive';
    case 'Revenue & Sales':
      return 'revenue';
    case 'Marketing & Growth':
      return 'marketing';
    case 'Product & Development':
      return 'product';
    case 'Creative & Brand':
      return 'creative';
    case 'AI Engineering':
      return 'ai-core';
    case 'Operations & Finance':
      return 'operations';
    case 'Industry Adaptation':
      return 'industry';
    case 'Governance & Risk':
      return 'governance';
    case 'Infrastructure Core':
      return 'infrastructure';
    case 'Intelligence & Evolution':
      return 'evolution';
    case 'Autonomy Control':
      return 'autonomy';
    default:
      return 'operations';
  }
}

export function scopeFromAuth(auth: AuthContext): TenantScope {
  return {
    tenantId: auth.tenantId,
    workspaceId: auth.workspaceId
  };
}

type BillingSubscriptionStatus = 'trialing' | 'active' | 'past_due' | 'canceled';

function normalizeBillingPlanInput(value: unknown): 'free' | 'pro' | 'enterprise' {
  const normalized = String(value ?? '')
    .trim()
    .toLowerCase();
  if (normalized === 'free' || normalized === 'pro' || normalized === 'enterprise') {
    return normalized;
  }
  if (normalized === 'starter') {
    return 'free';
  }
  if (normalized === 'growth') {
    return 'pro';
  }

  return 'pro';
}

function normalizeBillingSubscriptionStatus(value: unknown): BillingSubscriptionStatus {
  const normalized = String(value ?? '')
    .trim()
    .toLowerCase();
  switch (normalized) {
    case 'trialing':
    case 'active':
    case 'past_due':
    case 'canceled':
      return normalized;
    default:
      return 'active';
  }
}

async function ensureBillingSubscriptionLoaded(scope: TenantScope): Promise<void> {
  if (saasBillingCoreController.getSubscription(scope)) {
    return;
  }

  const existingRows = await scopedQuery<{
    plan: string;
    status: string | null;
    stripe_customer_id: string | null;
    currency: string | null;
    hard_throttle: boolean | null;
  }>(
    scope,
    `select plan, status, stripe_customer_id, currency, hard_throttle
     from subscriptions
     where tenant_id = $1 and workspace_id = $2
     limit 1`,
    [scope.tenantId, scope.workspaceId]
  );
  const existing = existingRows[0];

  if (existing) {
    saasBillingCoreController.upsertSubscription({
      tenantId: scope.tenantId,
      workspaceId: scope.workspaceId,
      plan: normalizeBillingPlanInput(existing.plan),
      status: normalizeBillingSubscriptionStatus(existing.status),
      stripeCustomerId: existing.stripe_customer_id ?? undefined,
      currency: existing.currency === 'INR' ? 'INR' : 'USD',
      hardThrottle:
        typeof existing.hard_throttle === 'boolean' ? existing.hard_throttle : undefined
    });
    return;
  }

  const workspaceRows = await scopedQuery<{
    plan_tier: string | null;
  }>(
    scope,
    `select coalesce(t.plan_tier, 'pro') as plan_tier
     from workspaces w
     join tenants t on t.id = w.tenant_id
     where w.tenant_id = $1 and w.id = $2
     limit 1`,
    [scope.tenantId, scope.workspaceId]
  );
  const plan = normalizeBillingPlanInput(workspaceRows[0]?.plan_tier);

  saasBillingCoreController.upsertSubscription({
    tenantId: scope.tenantId,
    workspaceId: scope.workspaceId,
    plan,
    status: 'active'
  });
}

function assertEmail(email: string): string {
  const normalized = email.trim().toLowerCase();
  if (!normalized || !normalized.includes('@')) {
    throw new ApiError(400, 'A valid email is required');
  }

  return normalized;
}

function assertWorkspaceName(name: string): string {
  const normalized = name.trim();
  if (normalized.length < 2) {
    throw new ApiError(400, 'Workspace name must be at least 2 characters');
  }

  return normalized;
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 48);
}

export async function authorizeRequest(
  request: NextRequest,
  endpointPath: string,
  method: HttpMethod,
  allowPublic = false
): Promise<AuthContext | undefined> {
  initializeBackendRuntime();
  const env = getBackendEnv();

  if (allowPublic) {
    try {
      const claims = verifyRequestClaims(request, env.gatewayAuthSecret);
      return {
        userId: claims.sub,
        email: typeof claims.email === 'string' ? claims.email : undefined,
        tenantId: claims.tenantId,
        workspaceId: claims.workspaceId,
        roles: claims.roles
      };
    } catch {
      return undefined;
    }
  }

  let claims;
  try {
    claims = verifyRequestClaims(request, env.gatewayAuthSecret);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Missing authentication token';
    throw new ApiError(401, message);
  }
  const authHeader = request.headers.get('authorization')?.trim();
  const cookieToken = request.cookies.get('ao_auth_token')?.value?.trim();
  const forwardedAuthorization =
    authHeader && authHeader.length > 0
      ? authHeader
      : cookieToken && cookieToken.length > 0
        ? `Bearer ${cookieToken}`
        : undefined;
  const auth = evaluateGatewayRequest({
    path: endpointPath,
    method,
    headers: {
      authorization: forwardedAuthorization,
      cookie: request.headers.get('cookie') ?? ''
    },
    tenantId: claims.tenantId,
    workspaceId: claims.workspaceId
  });

  if (!auth.allowed) {
    throw new ApiError(auth.status, auth.reason);
  }

  await ensureBillingSubscriptionLoaded({
    tenantId: claims.tenantId,
    workspaceId: claims.workspaceId
  });

  return {
    userId: claims.sub,
    email: typeof claims.email === 'string' ? claims.email : undefined,
    tenantId: claims.tenantId,
    workspaceId: claims.workspaceId,
    roles: claims.roles
  };
}

async function ensureTenantAndWorkspace(input: {
  tenantId: string;
  tenantName: string;
  workspaceId: string;
  workspaceName: string;
}): Promise<void> {
  await unsafeQuery(
    `insert into tenants (id, name, plan_tier)
     values ($1, $2, 'pro')
     on conflict (id) do update set name = excluded.name`,
    [input.tenantId, input.tenantName]
  );

  await unsafeQuery(
    `insert into workspaces (id, tenant_id, name)
     values ($1, $2, $3)
     on conflict (id) do update set name = excluded.name`,
    [input.workspaceId, input.tenantId, input.workspaceName]
  );
}

async function ensureWorkspaceMembership(input: {
  tenantId: string;
  workspaceId: string;
  userId: string;
  roles: string[];
}): Promise<void> {
  await unsafeQuery(
    `insert into workspace_memberships (tenant_id, workspace_id, user_id, roles)
     values ($1, $2, $3, $4::text[])
     on conflict (tenant_id, workspace_id, user_id)
     do update set roles = excluded.roles, updated_at = now()`,
    [input.tenantId, input.workspaceId, input.userId, input.roles]
  );
}

export async function signupAccount(input: {
  email: string;
  password: string;
  workspaceName: string;
  tenantName?: string;
}): Promise<{
  token: string;
  tenantId: string;
  workspaceId: string;
}> {
  initializeBackendRuntime();
  const env = getBackendEnv();

  const email = assertEmail(input.email);
  const workspaceName = assertWorkspaceName(input.workspaceName);
  const tenantName = input.tenantName?.trim() || `${workspaceName} Tenant`;
  const passwordHash = hashPassword(input.password);

  const existing = await unsafeQuery<{ id: string }>(
    `select id from app_users where email = $1 limit 1`,
    [email]
  );
  if (existing[0]) {
    throw new ApiError(409, 'User with this email already exists');
  }

  const userId = `user-${randomUUID()}`;
  const tenantId = `tenant-${slugify(tenantName)}-${randomUUID().slice(0, 8)}`;
  const workspaceId = `workspace-${slugify(workspaceName)}-${randomUUID().slice(0, 8)}`;

  await unsafeQuery(
    `insert into app_users (id, email, password_hash, display_name)
     values ($1, $2, $3, $4)`,
    [userId, email, passwordHash, email.split('@')[0]]
  );

  await ensureTenantAndWorkspace({
    tenantId,
    tenantName,
    workspaceId,
    workspaceName
  });
  await ensureWorkspaceMembership({
    tenantId,
    workspaceId,
    userId,
    roles: [...DEFAULT_ROLES]
  });

  saasBillingCoreController.upsertSubscription({
    tenantId,
    workspaceId,
    plan: 'pro',
    status: 'active'
  });

  const token = createJwtToken({
    secret: env.gatewayAuthSecret,
    userId,
    email,
    tenantId,
    workspaceId,
    roles: [...DEFAULT_ROLES]
  });

  return {
    token,
    tenantId,
    workspaceId
  };
}

export async function loginAccount(input: {
  email: string;
  password: string;
}): Promise<{
  token: string;
  tenantId: string;
  workspaceId: string;
}> {
  initializeBackendRuntime();
  const env = getBackendEnv();
  const email = assertEmail(input.email);

  const users = await unsafeQuery<{
    id: string;
    password_hash: string;
  }>(`select id, password_hash from app_users where email = $1 limit 1`, [email]);
  const user = users[0];
  if (!user || !verifyPassword(input.password, user.password_hash)) {
    throw new ApiError(401, 'Invalid email or password');
  }

  const memberships = await unsafeQuery<{
    tenant_id: string;
    workspace_id: string;
    roles: string[];
  }>(
    `select tenant_id, workspace_id, roles
     from workspace_memberships
     where user_id = $1
     order by updated_at desc
     limit 1`,
    [user.id]
  );
  const membership = memberships[0];
  if (!membership) {
    throw new ApiError(403, 'No workspace membership found for this account');
  }

  const roles = membership.roles?.length ? membership.roles : [...DEFAULT_ROLES];
  const token = createJwtToken({
    secret: env.gatewayAuthSecret,
    userId: user.id,
    email,
    tenantId: membership.tenant_id,
    workspaceId: membership.workspace_id,
    roles
  });

  return {
    token,
    tenantId: membership.tenant_id,
    workspaceId: membership.workspace_id
  };
}

export async function ensureWorkspaceBootstrap(scope: TenantScope): Promise<void> {
  const existing = await scopedQuery<{ count: string }>(
    scope,
    `select count(*)::text as count from workspace_agent_configs`
  );
  const count = Number(existing[0]?.count ?? '0');
  if (count > 0) {
    return;
  }

  const defaults = listMarketplaceAgentCatalog().slice(0, 8);
  for (const agent of defaults) {
    await scopedQuery(
      scope,
      `insert into workspace_agent_configs (
        tenant_id, workspace_id, agent_id, enabled, autonomy_level, allowed_actions, capabilities,
        execution_type, department, description, monthly_budget, run_cost
      ) values ($1,$2,$3,true,$4,$5::text[],$6::text[],$7,$8,$9,$10,$11)
      on conflict (tenant_id, workspace_id, agent_id)
      do update set
        enabled = excluded.enabled,
        autonomy_level = excluded.autonomy_level,
        allowed_actions = excluded.allowed_actions,
        capabilities = excluded.capabilities,
        execution_type = excluded.execution_type,
        department = excluded.department,
        description = excluded.description,
        monthly_budget = excluded.monthly_budget,
        run_cost = excluded.run_cost,
        updated_at = now()`,
      [
        scope.tenantId,
        scope.workspaceId,
        agent.id,
        agent.autonomyLevel,
        [...agent.capabilities],
        [...agent.capabilities],
        agent.executionType,
        agent.department,
        agent.description,
        agent.monthlyBudget,
        agent.runCost
      ]
    );

    budgetController.configureBudget({
      engineId: agent.id,
      tenantId: scope.tenantId,
      workspaceId: scope.workspaceId,
      agentId: agent.id,
      monthlyCeiling: agent.monthlyBudget,
      currency: 'USD',
      warningThresholdPct: 0.8
    });
  }
}

export async function loadWorkspaceAgents(scope: TenantScope): Promise<WorkspaceAgentRecord[]> {
  await ensureWorkspaceBootstrap(scope);

  const rows = await scopedQuery<{
    agent_id: string;
    enabled: boolean;
    autonomy_level: number;
    allowed_actions: string[] | null;
    capabilities: string[] | null;
    execution_type: 'API' | 'Browser' | 'Hybrid';
    department: string;
    description: string;
    monthly_budget: number;
    run_cost: number;
    spent_budget: number;
    last_status: string | null;
    last_execution_at: string | null;
  }>(
    scope,
    `select
      c.agent_id,
      c.enabled,
      c.autonomy_level,
      c.allowed_actions,
      c.capabilities,
      c.execution_type,
      c.department,
      c.description,
      c.monthly_budget,
      c.run_cost,
      coalesce(s.spent_budget, 0)::float8 as spent_budget,
      ex.status as last_status,
      ex.updated_at::text as last_execution_at
    from workspace_agent_configs c
    left join (
      select agent_id, sum(amount)::float8 as spent_budget
      from spend_records
      where date_trunc('month', created_at) = date_trunc('month', now())
      group by agent_id
    ) s on s.agent_id = c.agent_id
    left join lateral (
      select status, updated_at
      from execution_jobs ej
      where ej.agent_id = c.agent_id
      order by ej.updated_at desc
      limit 1
    ) ex on true
    order by c.agent_id asc`
  );

  return rows.map((row) => {
    const catalog = findMarketplaceAgent(row.agent_id);
    const monthlyBudget = Number(row.monthly_budget ?? catalog?.monthlyBudget ?? 0);
    const spentBudget = Number(row.spent_budget ?? 0);
    const burnForecast = Number(((spentBudget / Math.max(new Date().getUTCDate(), 1)) * 30).toFixed(2));

    let status: WorkspaceAgentRecord['status'] = 'idle';
    if (row.last_status === 'running' || row.last_status === 'queued') {
      status = 'running';
    } else if (row.last_status === 'failed') {
      status = 'degraded';
    }

    return {
      id: row.agent_id,
      tenantId: scope.tenantId,
      workspaceId: scope.workspaceId,
      name: catalog?.name ?? row.agent_id,
      domain: catalog?.domain ?? 'infrastructure-core',
      department: (row.department as WorkspaceAgentRecord['department']) ?? catalog?.department ?? 'Infrastructure Core',
      description: row.description ?? catalog?.description ?? 'Workspace-scoped autonomous service.',
      autonomyLevel: (Number(row.autonomy_level) as 1 | 2 | 3 | 4) ?? catalog?.autonomyLevel ?? 2,
      capabilities: row.capabilities ?? catalog?.capabilities ?? [],
      executionType: row.execution_type ?? catalog?.executionType ?? 'API',
      enabled: Boolean(row.enabled),
      allowedActions: row.allowed_actions ?? row.capabilities ?? catalog?.capabilities ?? [],
      status,
      monthlyBudget,
      spentBudget,
      burnForecast,
      lastExecutionAt: row.last_execution_at ?? undefined
    };
  });
}

export async function loadWorkspaceGoals(scope: TenantScope): Promise<WorkspaceGoalRecord[]> {
  const rows = await scopedQuery<{
    id: string;
    agent_id: string;
    kpi: string;
    threshold: number;
    current_value: number;
    status: 'active' | 'at_risk' | 'completed' | 'paused';
    budget_limit: number;
    updated_at: string;
  }>(
    scope,
    `select id, agent_id, kpi, threshold, current_value, status, budget_limit, updated_at::text
     from goals
     order by updated_at desc
     limit 200`
  );

  return rows.map((row) => {
    const parts = String(row.kpi ?? '').split(':');
    const title = parts.length >= 2 ? parts.slice(1, -1).join(':') || parts[1] : row.kpi;
    const owner = parts[0] ?? row.agent_id;
    return {
      id: row.id,
      title,
      ownerEngineId: owner,
      agentId: row.agent_id,
      targetValue: Number(row.threshold),
      currentValue: Number(row.current_value),
      status: row.status,
      budgetLimit: Number(row.budget_limit),
      updatedAt: row.updated_at
    };
  });
}

export async function loadWorkspaceBudgets(scope: TenantScope): Promise<WorkspaceBudgetRecord[]> {
  const rows = await scopedQuery<{
    agent_id: string;
    monthly_ceiling: number;
    warning_threshold_pct: number;
    currency: string;
    spent_budget: number;
  }>(
    scope,
    `select
      b.agent_id,
      b.monthly_ceiling,
      b.warning_threshold_pct,
      b.currency,
      coalesce(s.spent_budget, 0)::float8 as spent_budget
    from budget_policies b
    left join (
      select agent_id, sum(amount)::float8 as spent_budget
      from spend_records
      where date_trunc('month', created_at) = date_trunc('month', now())
      group by agent_id
    ) s on s.agent_id = b.agent_id
    order by b.agent_id asc`
  );

  return rows.map((row) => {
    const spent = Number(row.spent_budget ?? 0);
    return {
      agentId: row.agent_id,
      monthlyCeiling: Number(row.monthly_ceiling ?? 0),
      warningThresholdPct: Number(row.warning_threshold_pct ?? 0.8),
      currency: row.currency,
      spent,
      burnForecast: Number(((spent / Math.max(new Date().getUTCDate(), 1)) * 30).toFixed(2))
    };
  });
}

export async function loadAuditEvents(scope: TenantScope): Promise<AuditEventRecord[]> {
  const rows = await scopedQuery<{
    id: string;
    agent_id: string;
    objective_id: string;
    action: string;
    status: string;
    risk_impact: number;
    created_at: string;
  }>(
    scope,
    `select id, agent_id, objective_id, action, status, risk_impact, created_at::text
     from audit_events
     order by created_at desc
     limit 200`
  );

  return rows.map((row) => ({
    id: row.id,
    agentId: row.agent_id,
    objectiveId: row.objective_id,
    action: row.action,
    status: row.status,
    riskImpact: Number(row.risk_impact),
    createdAt: row.created_at
  }));
}

export async function loadWorkspaceStatus(scope: TenantScope): Promise<WorkspaceStatus> {
  const workspace = await scopedQuery<{
    tenant_id: string;
    tenant_name: string;
    workspace_id: string;
    workspace_name: string;
    plan_tier: string;
  }>(
    scope,
    `select
      t.id as tenant_id,
      t.name as tenant_name,
      w.id as workspace_id,
      w.name as workspace_name,
      coalesce(s.plan, t.plan_tier, 'pro') as plan_tier
    from workspaces w
    join tenants t on t.id = w.tenant_id
    left join subscriptions s on s.tenant_id = w.tenant_id and s.workspace_id = w.id
    where w.tenant_id = $1 and w.id = $2
    limit 1`,
    [scope.tenantId, scope.workspaceId]
  );
  const row = workspace[0];
  if (!row) {
    throw new ApiError(404, 'Workspace scope not found');
  }

  const agents = await loadWorkspaceAgents(scope);
  const budgets = await loadWorkspaceBudgets(scope);

  let autonomyMode: WorkspaceStatus['autonomyMode'] = 'governed';
  const enabledAgents = agents.filter((agent) => agent.enabled);
  if (enabledAgents.some((agent) => agent.autonomyLevel >= 4)) {
    autonomyMode = 'autonomous';
  } else if (enabledAgents.length > 0 && enabledAgents.every((agent) => agent.autonomyLevel <= 2)) {
    autonomyMode = 'restricted';
  }

  let budgetState: WorkspaceStatus['budgetState'] = 'healthy';
  if (budgets.some((budget) => budget.spent >= budget.monthlyCeiling)) {
    budgetState = 'critical';
  } else if (budgets.some((budget) => budget.spent >= budget.monthlyCeiling * budget.warningThresholdPct)) {
    budgetState = 'warning';
  }

  return {
    tenantId: row.tenant_id,
    workspaceId: row.workspace_id,
    tenantName: row.tenant_name,
    workspaceName: row.workspace_name,
    planTier: row.plan_tier,
    autonomyMode,
    budgetState
  };
}

export async function loadMarketplaceSelection(scope: TenantScope): Promise<string[]> {
  const rows = await scopedQuery<{ agent_id: string }>(
    scope,
    `select agent_id
     from workspace_agent_configs
     where enabled = true
     order by agent_id asc`
  );

  return rows.map((row) => row.agent_id);
}

export type ToolkitCriticalityLevel = 'critical' | 'high' | 'medium' | 'low';

function assertToolkitCriticalityLevel(value: string): ToolkitCriticalityLevel {
  switch (value) {
    case 'critical':
    case 'high':
    case 'medium':
    case 'low':
      return value;
    default:
      throw new ApiError(400, 'level must be one of: critical, high, medium, low');
  }
}

export interface ToolkitCriticalityOverrideRecord {
  tenantId: string;
  workspaceId: string;
  agentId: string;
  toolkitSlug: string;
  level: ToolkitCriticalityLevel;
  updatedAt: string;
  updatedBy?: string;
}

export async function loadToolkitCriticalityOverrides(
  scope: TenantScope,
  input?: {
    agentId?: string;
  }
): Promise<ToolkitCriticalityOverrideRecord[]> {
  const agentId = input?.agentId?.trim();
  const values: unknown[] = [];
  let where = '';
  if (agentId) {
    values.push(agentId);
    where = 'where agent_id = $1';
  }

  const rows = await scopedQuery<{
    tenant_id: string;
    workspace_id: string;
    agent_id: string;
    toolkit_slug: string;
    level: ToolkitCriticalityLevel;
    updated_at: string;
    updated_by: string | null;
  }>(
    scope,
    `select tenant_id, workspace_id, agent_id, toolkit_slug, level, updated_at::text, updated_by
     from toolkit_criticality_overrides
     ${where}
     order by agent_id asc, toolkit_slug asc`,
    values
  );

  return rows.map((row) => ({
    tenantId: row.tenant_id,
    workspaceId: row.workspace_id,
    agentId: row.agent_id,
    toolkitSlug: row.toolkit_slug,
    level: row.level,
    updatedAt: row.updated_at,
    updatedBy: row.updated_by ?? undefined
  }));
}

export async function upsertToolkitCriticalityOverrideRecord(
  scope: TenantScope,
  input: {
    agentId: string;
    toolkitSlug: string;
    level: string;
    updatedBy?: string;
  }
): Promise<ToolkitCriticalityOverrideRecord> {
  const agentId = input.agentId.trim();
  const toolkitSlug = input.toolkitSlug.trim();
  if (!agentId || !toolkitSlug) {
    throw new ApiError(400, 'agentId and toolkitSlug are required');
  }

  const level = assertToolkitCriticalityLevel(input.level.trim().toLowerCase());
  const updatedBy = input.updatedBy?.trim() || null;

  const rows = await scopedQuery<{
    tenant_id: string;
    workspace_id: string;
    agent_id: string;
    toolkit_slug: string;
    level: ToolkitCriticalityLevel;
    updated_at: string;
    updated_by: string | null;
  }>(
    scope,
    `insert into toolkit_criticality_overrides (
      tenant_id, workspace_id, agent_id, toolkit_slug, level, updated_by, updated_at
    ) values ($1, $2, $3, $4, $5, $6, now())
    on conflict (tenant_id, workspace_id, agent_id, toolkit_slug)
    do update set
      level = excluded.level,
      updated_by = excluded.updated_by,
      updated_at = now()
    returning tenant_id, workspace_id, agent_id, toolkit_slug, level, updated_at::text, updated_by`,
    [scope.tenantId, scope.workspaceId, agentId, toolkitSlug, level, updatedBy]
  );
  const row = rows[0];
  if (!row) {
    throw new ApiError(500, 'Failed to persist toolkit criticality override');
  }

  return {
    tenantId: row.tenant_id,
    workspaceId: row.workspace_id,
    agentId: row.agent_id,
    toolkitSlug: row.toolkit_slug,
    level: row.level,
    updatedAt: row.updated_at,
    updatedBy: row.updated_by ?? undefined
  };
}

export async function deleteToolkitCriticalityOverrideRecord(
  scope: TenantScope,
  input: {
    agentId: string;
    toolkitSlug: string;
  }
): Promise<{ deleted: boolean }> {
  const agentId = input.agentId.trim();
  const toolkitSlug = input.toolkitSlug.trim();
  if (!agentId || !toolkitSlug) {
    throw new ApiError(400, 'agentId and toolkitSlug are required');
  }

  const rows = await scopedQuery<{ deleted: boolean }>(
    scope,
    `delete from toolkit_criticality_overrides
     where tenant_id = $1 and workspace_id = $2 and agent_id = $3 and toolkit_slug = $4
     returning true as deleted`,
    [scope.tenantId, scope.workspaceId, agentId, toolkitSlug]
  );

  return {
    deleted: Boolean(rows[0]?.deleted)
  };
}

export async function ensureDefaultGoals(
  scope: TenantScope,
  preferredAgentIds?: string[]
): Promise<void> {
  const countRows = await scopedQuery<{ count: string }>(
    scope,
    `select count(*)::text as count from goals`
  );
  const goalCount = Number(countRows[0]?.count ?? '0');
  if (goalCount > 0) {
    return;
  }

  const ids = (preferredAgentIds ?? (await loadMarketplaceSelection(scope)))
    .filter((value, index, list) => list.indexOf(value) === index)
    .slice(0, 4);

  for (const agentId of ids) {
    const metadata = findMarketplaceAgent(agentId);
    const target = metadata?.runCost ? Math.max(5, Math.round(metadata.runCost / 800)) : 10;
    const budget = metadata?.monthlyBudget ? Math.max(10_000, Math.round(metadata.monthlyBudget * 0.2)) : 75_000;
    goalController.createGoal({
      title: `Increase ${metadata?.name ?? agentId} throughput`,
      ownerEngineId: agentId,
      tenantId: scope.tenantId,
      workspaceId: scope.workspaceId,
      agentId,
      comparator: 'gte',
      targetValue: target,
      budgetCeiling: budget,
      escalationThresholdPct: 0.55
    });
  }
}

export async function saveMarketplaceSelection(
  scope: TenantScope,
  requestedAgentIds: string[]
): Promise<string[]> {
  const selected = requestedAgentIds
    .map((value) => String(value).trim())
    .filter((value) => value.length > 0)
    .filter((value, index, list) => list.indexOf(value) === index);
  if (selected.length === 0) {
    throw new ApiError(400, 'At least one agent must be selected');
  }

  const validMetadata = selected.map((agentId) => {
    const metadata = findMarketplaceAgent(agentId);
    if (!metadata) {
      throw new ApiError(400, `Unknown agent id: ${agentId}`);
    }

    return metadata;
  });

  const existingRows = await scopedQuery<{ agent_id: string }>(
    scope,
    `select agent_id from workspace_agent_configs`
  );
  const existing = new Set(existingRows.map((row) => row.agent_id));
  const selectedSet = new Set(selected);

  for (const metadata of validMetadata) {
    await scopedQuery(
      scope,
      `insert into workspace_agent_configs (
        tenant_id, workspace_id, agent_id, enabled, autonomy_level, allowed_actions, capabilities,
        execution_type, department, description, monthly_budget, run_cost
      ) values ($1,$2,$3,true,$4,$5::text[],$6::text[],$7,$8,$9,$10,$11)
      on conflict (tenant_id, workspace_id, agent_id)
      do update set
        enabled = true,
        autonomy_level = excluded.autonomy_level,
        allowed_actions = excluded.allowed_actions,
        capabilities = excluded.capabilities,
        execution_type = excluded.execution_type,
        department = excluded.department,
        description = excluded.description,
        monthly_budget = excluded.monthly_budget,
        run_cost = excluded.run_cost,
        updated_at = now()`,
      [
        scope.tenantId,
        scope.workspaceId,
        metadata.id,
        metadata.autonomyLevel,
        [...metadata.capabilities],
        [...metadata.capabilities],
        metadata.executionType,
        metadata.department,
        metadata.description,
        metadata.monthlyBudget,
        metadata.runCost
      ]
    );

    budgetController.configureBudget({
      engineId: metadata.id,
      tenantId: scope.tenantId,
      workspaceId: scope.workspaceId,
      agentId: metadata.id,
      monthlyCeiling: metadata.monthlyBudget,
      currency: 'USD',
      warningThresholdPct: 0.8
    });
  }

  for (const row of existingRows) {
    if (selectedSet.has(row.agent_id)) {
      continue;
    }

    await scopedQuery(
      scope,
      `update workspace_agent_configs
       set enabled = false, updated_at = now()
       where tenant_id = $1 and workspace_id = $2 and agent_id = $3`,
      [scope.tenantId, scope.workspaceId, row.agent_id]
    );
  }

  await ensureDefaultGoals(scope, selected);
  return loadMarketplaceSelection(scope);
}

export async function updateWorkspaceAgent(
  scope: TenantScope,
  input: {
    agentId: string;
    enabled?: boolean;
    autonomyLevel?: 1 | 2 | 3 | 4;
    allowedActions?: string[];
  }
): Promise<WorkspaceAgentRecord> {
  const agentId = input.agentId.trim();
  if (!agentId) {
    throw new ApiError(400, 'agentId is required');
  }

  const existingRows = await scopedQuery<{
    enabled: boolean;
    autonomy_level: number;
    allowed_actions: string[] | null;
  }>(
    scope,
    `select enabled, autonomy_level, allowed_actions
     from workspace_agent_configs
     where tenant_id = $1 and workspace_id = $2 and agent_id = $3
     limit 1`,
    [scope.tenantId, scope.workspaceId, agentId]
  );
  const existing = existingRows[0];
  const metadata = findMarketplaceAgent(agentId);
  if (!existing && !metadata) {
    throw new ApiError(404, `Agent ${agentId} is not available in marketplace`);
  }

  if (!existing && metadata) {
    await scopedQuery(
      scope,
      `insert into workspace_agent_configs (
        tenant_id, workspace_id, agent_id, enabled, autonomy_level, allowed_actions, capabilities,
        execution_type, department, description, monthly_budget, run_cost
      ) values ($1,$2,$3,true,$4,$5::text[],$6::text[],$7,$8,$9,$10,$11)
      on conflict (tenant_id, workspace_id, agent_id) do nothing`,
      [
        scope.tenantId,
        scope.workspaceId,
        metadata.id,
        metadata.autonomyLevel,
        [...metadata.capabilities],
        [...metadata.capabilities],
        metadata.executionType,
        metadata.department,
        metadata.description,
        metadata.monthlyBudget,
        metadata.runCost
      ]
    );
  }

  const nextEnabled = typeof input.enabled === 'boolean' ? input.enabled : (existing?.enabled ?? true);
  const nextAutonomy = input.autonomyLevel ?? ((existing?.autonomy_level ?? metadata?.autonomyLevel ?? 2) as 1 | 2 | 3 | 4);
  const nextActions =
    input.allowedActions && input.allowedActions.length > 0
      ? input.allowedActions
      : (existing?.allowed_actions ?? metadata?.capabilities ?? []);

  await scopedQuery(
    scope,
    `update workspace_agent_configs
     set enabled = $4,
         autonomy_level = $5,
         allowed_actions = $6::text[],
         updated_at = now()
     where tenant_id = $1 and workspace_id = $2 and agent_id = $3`,
    [scope.tenantId, scope.workspaceId, agentId, nextEnabled, nextAutonomy, nextActions]
  );

  const updated = await loadWorkspaceAgents(scope);
  const record = updated.find((item) => item.id === agentId);
  if (!record) {
    throw new ApiError(404, 'Agent could not be loaded after update');
  }

  return record;
}

export async function createWorkspaceGoal(
  scope: TenantScope,
  input: {
    agentId: string;
    title: string;
    targetValue: number;
    budgetLimit: number;
  }
): Promise<WorkspaceGoalRecord> {
  const agentId = input.agentId.trim();
  const title = input.title.trim();
  if (!agentId || !title) {
    throw new ApiError(400, 'agentId and title are required');
  }

  const targetValue = Number(input.targetValue);
  const budgetLimit = Number(input.budgetLimit);
  if (!Number.isFinite(targetValue) || targetValue <= 0) {
    throw new ApiError(400, 'targetValue must be greater than 0');
  }
  if (!Number.isFinite(budgetLimit) || budgetLimit <= 0) {
    throw new ApiError(400, 'budgetLimit must be greater than 0');
  }

  const goal = goalController.createGoal({
    title,
    ownerEngineId: agentId,
    tenantId: scope.tenantId,
    workspaceId: scope.workspaceId,
    agentId,
    comparator: 'gte',
    targetValue,
    budgetCeiling: budgetLimit,
    escalationThresholdPct: 0.55
  });

  const allGoals = await loadWorkspaceGoals(scope);
  const created = allGoals.find((item) => item.id === goal.id);
  if (!created) {
    throw new ApiError(500, 'Goal created but could not be read back');
  }

  return created;
}

export async function updateWorkspaceGoal(
  scope: TenantScope,
  input: {
    goalId: string;
    title?: string;
    targetValue?: number;
    currentValue?: number;
    budgetLimit?: number;
    status?: 'active' | 'at_risk' | 'completed' | 'paused';
  }
): Promise<WorkspaceGoalRecord> {
  const goalId = input.goalId.trim();
  if (!goalId) {
    throw new ApiError(400, 'goalId is required');
  }

  const existingRows = await scopedQuery<{
    id: string;
    agent_id: string;
    kpi: string;
    threshold: number;
    current_value: number;
    status: 'active' | 'at_risk' | 'completed' | 'paused';
    budget_limit: number;
  }>(
    scope,
    `select id, agent_id, kpi, threshold, current_value, status, budget_limit
     from goals
     where tenant_id = $1 and workspace_id = $2 and id = $3
     limit 1`,
    [scope.tenantId, scope.workspaceId, goalId]
  );
  const existing = existingRows[0];
  if (!existing) {
    throw new ApiError(404, `Goal ${goalId} not found`);
  }

  const existingParts = String(existing.kpi ?? '').split(':');
  const ownerEngineId = existingParts[0] ?? existing.agent_id;
  const existingComparator = existingParts.length > 0 ? existingParts[existingParts.length - 1] : 'gte';
  const nextTitle =
    input.title?.trim() ||
    (existingParts.length >= 2 ? existingParts.slice(1, -1).join(':') || existingParts[1] : existing.kpi);
  const nextKpi = `${ownerEngineId}:${nextTitle}:${existingComparator || 'gte'}`;

  const rows = await scopedQuery<{
    id: string;
    agent_id: string;
    kpi: string;
    threshold: number;
    current_value: number;
    status: 'active' | 'at_risk' | 'completed' | 'paused';
    budget_limit: number;
    updated_at: string;
  }>(
    scope,
    `update goals
     set
       kpi = coalesce($4, kpi),
       threshold = coalesce($5, threshold),
       current_value = coalesce($6, current_value),
       budget_limit = coalesce($7, budget_limit),
       status = coalesce($8, status),
       updated_at = now()
     where tenant_id = $1 and workspace_id = $2 and id = $3
     returning id, agent_id, kpi, threshold, current_value, status, budget_limit, updated_at::text`,
    [
      scope.tenantId,
      scope.workspaceId,
      goalId,
      nextKpi,
      typeof input.targetValue === 'number' ? input.targetValue : null,
      typeof input.currentValue === 'number' ? input.currentValue : null,
      typeof input.budgetLimit === 'number' ? input.budgetLimit : null,
      input.status ?? null
    ]
  );
  const row = rows[0];
  if (!row) {
    throw new ApiError(500, `Goal ${goalId} could not be updated`);
  }

  const parts = String(row.kpi ?? '').split(':');
  const title = parts.length >= 2 ? parts.slice(1, -1).join(':') || parts[1] : row.kpi;
  const owner = parts[0] ?? row.agent_id;
  return {
    id: row.id,
    title,
    ownerEngineId: owner,
    agentId: row.agent_id,
    targetValue: Number(row.threshold),
    currentValue: Number(row.current_value),
    status: row.status,
    budgetLimit: Number(row.budget_limit),
    updatedAt: row.updated_at
  };
}

export async function updateWorkspaceBudget(
  scope: TenantScope,
  input: {
    agentId: string;
    monthlyCeiling: number;
    warningThresholdPct?: number;
  }
): Promise<WorkspaceBudgetRecord> {
  const agentId = input.agentId.trim();
  if (!agentId) {
    throw new ApiError(400, 'agentId is required');
  }

  const monthlyCeiling = Number(input.monthlyCeiling);
  if (!Number.isFinite(monthlyCeiling) || monthlyCeiling <= 0) {
    throw new ApiError(400, 'monthlyCeiling must be greater than 0');
  }
  const warningThresholdPct =
    typeof input.warningThresholdPct === 'number'
      ? input.warningThresholdPct
      : 0.8;

  budgetController.configureBudget({
    engineId: agentId,
    tenantId: scope.tenantId,
    workspaceId: scope.workspaceId,
    agentId,
    monthlyCeiling,
    currency: 'USD',
    warningThresholdPct
  });

  await scopedQuery(
    scope,
    `update workspace_agent_configs
     set monthly_budget = $4, updated_at = now()
     where tenant_id = $1 and workspace_id = $2 and agent_id = $3`,
    [scope.tenantId, scope.workspaceId, agentId, monthlyCeiling]
  );

  const budgets = await loadWorkspaceBudgets(scope);
  const budget = budgets.find((item) => item.agentId === agentId);
  if (!budget) {
    throw new ApiError(404, `Budget for ${agentId} not found`);
  }

  return budget;
}

export async function bootstrapWorkspaceSelection(
  scope: TenantScope,
  requestedAgentIds: string[]
): Promise<void> {
  await saveMarketplaceSelection(scope, requestedAgentIds);
  await ensureDefaultGoals(scope, requestedAgentIds);
}
