-- 002_saas_rls_policies.sql
-- Enforce row-level isolation by tenant/workspace session scope.

ALTER TABLE IF EXISTS workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS agents ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS budget_policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS spend_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS usage_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS audit_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS p_workspaces_scope ON workspaces;
CREATE POLICY p_workspaces_scope ON workspaces
  USING (tenant_id = current_setting('app.tenant_id', true));

DROP POLICY IF EXISTS p_agents_scope ON agents;
CREATE POLICY p_agents_scope ON agents
  USING (
    tenant_id = current_setting('app.tenant_id', true)
    AND workspace_id = current_setting('app.workspace_id', true)
  )
  WITH CHECK (
    tenant_id = current_setting('app.tenant_id', true)
    AND workspace_id = current_setting('app.workspace_id', true)
  );

DROP POLICY IF EXISTS p_goals_scope ON goals;
CREATE POLICY p_goals_scope ON goals
  USING (
    tenant_id = current_setting('app.tenant_id', true)
    AND workspace_id = current_setting('app.workspace_id', true)
  )
  WITH CHECK (
    tenant_id = current_setting('app.tenant_id', true)
    AND workspace_id = current_setting('app.workspace_id', true)
  );

DROP POLICY IF EXISTS p_budget_scope ON budget_policies;
CREATE POLICY p_budget_scope ON budget_policies
  USING (
    tenant_id = current_setting('app.tenant_id', true)
    AND workspace_id = current_setting('app.workspace_id', true)
  )
  WITH CHECK (
    tenant_id = current_setting('app.tenant_id', true)
    AND workspace_id = current_setting('app.workspace_id', true)
  );

DROP POLICY IF EXISTS p_spend_scope ON spend_records;
CREATE POLICY p_spend_scope ON spend_records
  USING (
    tenant_id = current_setting('app.tenant_id', true)
    AND workspace_id = current_setting('app.workspace_id', true)
  )
  WITH CHECK (
    tenant_id = current_setting('app.tenant_id', true)
    AND workspace_id = current_setting('app.workspace_id', true)
  );

DROP POLICY IF EXISTS p_usage_scope ON usage_events;
CREATE POLICY p_usage_scope ON usage_events
  USING (
    tenant_id = current_setting('app.tenant_id', true)
    AND workspace_id = current_setting('app.workspace_id', true)
  )
  WITH CHECK (
    tenant_id = current_setting('app.tenant_id', true)
    AND workspace_id = current_setting('app.workspace_id', true)
  );

DROP POLICY IF EXISTS p_subscriptions_scope ON subscriptions;
CREATE POLICY p_subscriptions_scope ON subscriptions
  USING (
    tenant_id = current_setting('app.tenant_id', true)
    AND workspace_id = current_setting('app.workspace_id', true)
  )
  WITH CHECK (
    tenant_id = current_setting('app.tenant_id', true)
    AND workspace_id = current_setting('app.workspace_id', true)
  );

DROP POLICY IF EXISTS p_audit_scope ON audit_events;
CREATE POLICY p_audit_scope ON audit_events
  USING (
    tenant_id = current_setting('app.tenant_id', true)
    AND workspace_id = current_setting('app.workspace_id', true)
  )
  WITH CHECK (
    tenant_id = current_setting('app.tenant_id', true)
    AND workspace_id = current_setting('app.workspace_id', true)
  );
