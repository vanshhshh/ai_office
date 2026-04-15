-- 006_toolkit_criticality_overrides.sql
-- Tenant/workspace-scoped toolkit criticality override storage with RLS.

CREATE TABLE IF NOT EXISTS toolkit_criticality_overrides (
  tenant_id TEXT NOT NULL REFERENCES tenants(id),
  workspace_id TEXT NOT NULL REFERENCES workspaces(id),
  agent_id TEXT NOT NULL,
  toolkit_slug TEXT NOT NULL,
  level TEXT NOT NULL CHECK (level IN ('critical', 'high', 'medium', 'low')),
  updated_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (tenant_id, workspace_id, agent_id, toolkit_slug)
);

CREATE INDEX IF NOT EXISTS idx_toolkit_criticality_scope
  ON toolkit_criticality_overrides(tenant_id, workspace_id, agent_id, updated_at DESC);

ALTER TABLE IF EXISTS toolkit_criticality_overrides ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS p_toolkit_criticality_scope ON toolkit_criticality_overrides;
CREATE POLICY p_toolkit_criticality_scope ON toolkit_criticality_overrides
  USING (
    tenant_id = current_setting('app.tenant_id', true)
    AND workspace_id = current_setting('app.workspace_id', true)
  )
  WITH CHECK (
    tenant_id = current_setting('app.tenant_id', true)
    AND workspace_id = current_setting('app.workspace_id', true)
  );
