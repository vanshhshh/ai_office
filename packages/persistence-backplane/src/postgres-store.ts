import { withRlsScope, type SqlClient } from './postgres-rls';
import type { TenantScope } from './types';

export interface GoalRow {
  id: string;
  tenantId: string;
  workspaceId: string;
  agentId: string;
  ownerEngineId: string;
  title: string;
  comparator: 'gte' | 'lte';
  targetValue: number;
  currentValue: number;
  escalationThresholdPct: number;
  budgetCeiling: number;
  status: 'active' | 'at_risk' | 'completed' | 'paused';
}

export interface BudgetPolicyRow {
  tenantId: string;
  workspaceId: string;
  agentId: string;
  engineId: string;
  monthlyCeiling: number;
  warningThresholdPct: number;
  currency: string;
}

export interface SpendRow {
  id: string;
  tenantId: string;
  workspaceId: string;
  agentId: string;
  engineId: string;
  amount: number;
  objectiveId?: string;
  note?: string;
}

export interface SubscriptionRow {
  tenantId: string;
  workspaceId: string;
  plan: string;
  status: string;
  stripeCustomerId?: string;
  baseFee: number;
  currency: string;
  hardThrottle: boolean;
}

export interface UsageEventRow {
  id: string;
  tenantId: string;
  workspaceId: string;
  metric: string;
  quantity: number;
  source: string;
}

export interface AuditEventRow {
  id: string;
  tenantId: string;
  workspaceId: string;
  agentId: string;
  objectiveId: string;
  action: string;
  status: string;
  riskImpact: number;
  hash?: string;
  previousHash?: string;
}

export interface TenantIntegrationRow {
  tenantId: string;
  workspaceId: string;
  toolkitSlug: string;
  connectionId: string;
  composioUserId: string;
  authConfigId?: string;
  status: string;
  scopes: string[];
  connectedAt: string;
}

export interface TenantCustomApiKeyRow {
  tenantId: string;
  workspaceId: string;
  integrationSlug: string;
  label: string;
  keyRef: string;
  maskedKey: string;
  status: 'active' | 'revoked';
  createdAt?: string;
  updatedAt?: string;
}

export interface ToolkitCriticalityOverrideRow {
  tenantId: string;
  workspaceId: string;
  agentId: string;
  toolkitSlug: string;
  level: 'critical' | 'high' | 'medium' | 'low';
  updatedBy?: string;
  updatedAt?: string;
}

export class PostgresStateStore {
  constructor(private readonly client: SqlClient) {}

  async upsertGoal(scope: TenantScope, row: GoalRow): Promise<void> {
    await withRlsScope(this.client, scope, async () => {
      await this.client.query(
        `insert into goals (
          id, tenant_id, workspace_id, agent_id, kpi, threshold, budget_limit, current_value, status, updated_at
        ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9, now())
        on conflict (tenant_id, workspace_id, id)
        do update set
          agent_id = excluded.agent_id,
          kpi = excluded.kpi,
          threshold = excluded.threshold,
          budget_limit = excluded.budget_limit,
          current_value = excluded.current_value,
          status = excluded.status,
          updated_at = now()`,
        [
          row.id,
          row.tenantId,
          row.workspaceId,
          row.agentId,
          `${row.ownerEngineId}:${row.title}:${row.comparator}`,
          row.targetValue,
          row.budgetCeiling,
          row.currentValue,
          row.status
        ]
      );
    });
  }

  async upsertBudgetPolicy(scope: TenantScope, row: BudgetPolicyRow): Promise<void> {
    await withRlsScope(this.client, scope, async () => {
      await this.client.query(
        `insert into budget_policies (
          tenant_id, workspace_id, agent_id, monthly_ceiling, currency, warning_threshold_pct, updated_at
        ) values ($1,$2,$3,$4,$5,$6, now())
        on conflict (tenant_id, workspace_id, agent_id)
        do update set
          monthly_ceiling = excluded.monthly_ceiling,
          currency = excluded.currency,
          warning_threshold_pct = excluded.warning_threshold_pct,
          updated_at = now()`,
        [
          row.tenantId,
          row.workspaceId,
          row.agentId,
          row.monthlyCeiling,
          row.currency,
          row.warningThresholdPct
        ]
      );
    });
  }

  async appendSpend(scope: TenantScope, row: SpendRow): Promise<void> {
    await withRlsScope(this.client, scope, async () => {
      await this.client.query(
        `insert into spend_records (
          id, tenant_id, workspace_id, agent_id, objective_id, amount, note, created_at
        ) values ($1,$2,$3,$4,$5,$6,$7, now())`,
        [
          row.id,
          row.tenantId,
          row.workspaceId,
          row.agentId,
          row.objectiveId ?? null,
          row.amount,
          row.note ?? null
        ]
      );
    });
  }

  async upsertSubscription(scope: TenantScope, row: SubscriptionRow): Promise<void> {
    await withRlsScope(this.client, scope, async () => {
      await this.client.query(
        `insert into subscriptions (
          tenant_id, workspace_id, plan, status, stripe_customer_id, base_fee, currency, hard_throttle, updated_at
        ) values ($1,$2,$3,$4,$5,$6,$7,$8, now())
        on conflict (tenant_id, workspace_id)
        do update set
          plan = excluded.plan,
          status = excluded.status,
          stripe_customer_id = excluded.stripe_customer_id,
          base_fee = excluded.base_fee,
          currency = excluded.currency,
          hard_throttle = excluded.hard_throttle,
          updated_at = now()`,
        [
          row.tenantId,
          row.workspaceId,
          row.plan,
          row.status,
          row.stripeCustomerId ?? null,
          row.baseFee,
          row.currency,
          row.hardThrottle
        ]
      );
    });
  }

  async appendUsageEvent(scope: TenantScope, row: UsageEventRow): Promise<void> {
    await withRlsScope(this.client, scope, async () => {
      await this.client.query(
        `insert into usage_events (
          id, tenant_id, workspace_id, metric, quantity, source, created_at
        ) values ($1,$2,$3,$4,$5,$6, now())`,
        [row.id, row.tenantId, row.workspaceId, row.metric, row.quantity, row.source]
      );
    });
  }

  async appendAuditEvent(scope: TenantScope, row: AuditEventRow): Promise<void> {
    await withRlsScope(this.client, scope, async () => {
      await this.client.query(
        `insert into audit_events (
          id, tenant_id, workspace_id, agent_id, objective_id, action, status, risk_impact, created_at
        ) values ($1,$2,$3,$4,$5,$6,$7,$8, now())`,
        [
          row.id,
          row.tenantId,
          row.workspaceId,
          row.agentId,
          row.objectiveId,
          row.action,
          row.status,
          row.riskImpact
        ]
      );
    });
  }

  async upsertTenantIntegration(scope: TenantScope, row: TenantIntegrationRow): Promise<void> {
    await withRlsScope(this.client, scope, async () => {
      await this.client.query(
        `insert into tenant_integrations (
          tenant_id, workspace_id, toolkit_slug, connection_id, composio_user_id, auth_config_id, status, scopes, connected_at, updated_at
        ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9, now())
        on conflict (tenant_id, workspace_id, toolkit_slug)
        do update set
          connection_id = excluded.connection_id,
          composio_user_id = excluded.composio_user_id,
          auth_config_id = excluded.auth_config_id,
          status = excluded.status,
          scopes = excluded.scopes,
          connected_at = excluded.connected_at,
          updated_at = now()`,
        [
          row.tenantId,
          row.workspaceId,
          row.toolkitSlug,
          row.connectionId,
          row.composioUserId,
          row.authConfigId ?? null,
          row.status,
          row.scopes,
          row.connectedAt
        ]
      );
    });
  }

  async listTenantIntegrations(scope: TenantScope): Promise<TenantIntegrationRow[]> {
    return withRlsScope(this.client, scope, async () => {
      const result = await this.client.query<{
        tenant_id: string;
        workspace_id: string;
        toolkit_slug: string;
        connection_id: string;
        composio_user_id: string;
        auth_config_id: string | null;
        status: string;
        scopes: string[] | null;
        connected_at: string;
      }>(
        `select tenant_id, workspace_id, toolkit_slug, connection_id, composio_user_id, auth_config_id, status, scopes, connected_at
         from tenant_integrations
         order by connected_at desc`
      );

      return result.rows.map((row) => ({
        tenantId: row.tenant_id,
        workspaceId: row.workspace_id,
        toolkitSlug: row.toolkit_slug,
        connectionId: row.connection_id,
        composioUserId: row.composio_user_id,
        authConfigId: row.auth_config_id ?? undefined,
        status: row.status,
        scopes: row.scopes ?? [],
        connectedAt: row.connected_at
      }));
    });
  }

  async deleteTenantIntegration(scope: TenantScope, connectionId: string): Promise<void> {
    await withRlsScope(this.client, scope, async () => {
      await this.client.query(
        `delete from tenant_integrations where connection_id = $1`,
        [connectionId]
      );
    });
  }

  async upsertTenantCustomApiKey(scope: TenantScope, row: TenantCustomApiKeyRow): Promise<void> {
    await withRlsScope(this.client, scope, async () => {
      await this.client.query(
        `insert into tenant_custom_api_keys (
          tenant_id, workspace_id, integration_slug, label, key_ref, masked_key, status, created_at, updated_at
        ) values ($1,$2,$3,$4,$5,$6,$7, now(), now())
        on conflict (tenant_id, workspace_id, integration_slug)
        do update set
          label = excluded.label,
          key_ref = excluded.key_ref,
          masked_key = excluded.masked_key,
          status = excluded.status,
          updated_at = now()`,
        [
          row.tenantId,
          row.workspaceId,
          row.integrationSlug,
          row.label,
          row.keyRef,
          row.maskedKey,
          row.status
        ]
      );
    });
  }

  async listTenantCustomApiKeys(scope: TenantScope): Promise<TenantCustomApiKeyRow[]> {
    return withRlsScope(this.client, scope, async () => {
      const result = await this.client.query<{
        tenant_id: string;
        workspace_id: string;
        integration_slug: string;
        label: string;
        key_ref: string;
        masked_key: string;
        status: 'active' | 'revoked';
        created_at: string;
        updated_at: string;
      }>(
        `select tenant_id, workspace_id, integration_slug, label, key_ref, masked_key, status, created_at, updated_at
         from tenant_custom_api_keys
         order by updated_at desc`
      );

      return result.rows.map((row) => ({
        tenantId: row.tenant_id,
        workspaceId: row.workspace_id,
        integrationSlug: row.integration_slug,
        label: row.label,
        keyRef: row.key_ref,
        maskedKey: row.masked_key,
        status: row.status,
        createdAt: row.created_at,
        updatedAt: row.updated_at
      }));
    });
  }

  async deleteTenantCustomApiKey(scope: TenantScope, integrationSlug: string): Promise<void> {
    await withRlsScope(this.client, scope, async () => {
      await this.client.query(
        `delete from tenant_custom_api_keys where integration_slug = $1`,
        [integrationSlug]
      );
    });
  }

  async upsertToolkitCriticalityOverride(
    scope: TenantScope,
    row: ToolkitCriticalityOverrideRow
  ): Promise<void> {
    await withRlsScope(this.client, scope, async () => {
      await this.client.query(
        `insert into toolkit_criticality_overrides (
          tenant_id, workspace_id, agent_id, toolkit_slug, level, updated_by, updated_at
        ) values ($1,$2,$3,$4,$5,$6, now())
        on conflict (tenant_id, workspace_id, agent_id, toolkit_slug)
        do update set
          level = excluded.level,
          updated_by = excluded.updated_by,
          updated_at = now()`,
        [
          row.tenantId,
          row.workspaceId,
          row.agentId,
          row.toolkitSlug,
          row.level,
          row.updatedBy ?? null
        ]
      );
    });
  }

  async listToolkitCriticalityOverrides(
    scope: TenantScope & {
      agentId?: string;
    }
  ): Promise<ToolkitCriticalityOverrideRow[]> {
    return withRlsScope(this.client, scope, async () => {
      const whereAgent = scope.agentId
        ? 'where agent_id = $1'
        : '';
      const values: unknown[] = scope.agentId ? [scope.agentId] : [];
      const result = await this.client.query<{
        tenant_id: string;
        workspace_id: string;
        agent_id: string;
        toolkit_slug: string;
        level: 'critical' | 'high' | 'medium' | 'low';
        updated_by: string | null;
        updated_at: string | null;
      }>(
        `select tenant_id, workspace_id, agent_id, toolkit_slug, level, updated_by, updated_at
         from toolkit_criticality_overrides
         ${whereAgent}
         order by agent_id asc, toolkit_slug asc`,
        values
      );

      return result.rows.map((item) => ({
        tenantId: item.tenant_id,
        workspaceId: item.workspace_id,
        agentId: item.agent_id,
        toolkitSlug: item.toolkit_slug,
        level: item.level,
        updatedBy: item.updated_by ?? undefined,
        updatedAt: item.updated_at ?? undefined
      }));
    });
  }

  async deleteToolkitCriticalityOverride(
    scope: TenantScope,
    input: {
      agentId: string;
      toolkitSlug: string;
    }
  ): Promise<void> {
    await withRlsScope(this.client, scope, async () => {
      await this.client.query(
        `delete from toolkit_criticality_overrides where agent_id = $1 and toolkit_slug = $2`,
        [input.agentId, input.toolkitSlug]
      );
    });
  }
}
