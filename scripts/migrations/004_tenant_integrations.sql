-- 004_tenant_integrations.sql
-- Tenant-scoped Composio integration state + custom API key references.

CREATE TABLE IF NOT EXISTS tenant_integrations (
  tenant_id TEXT NOT NULL REFERENCES tenants(id),
  workspace_id TEXT NOT NULL REFERENCES workspaces(id),
  toolkit_slug TEXT NOT NULL,
  connection_id TEXT NOT NULL,
  composio_user_id TEXT NOT NULL,
  auth_config_id TEXT,
  status TEXT NOT NULL,
  scopes TEXT[] NOT NULL DEFAULT '{}',
  connected_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (tenant_id, workspace_id, toolkit_slug),
  UNIQUE (connection_id)
);

CREATE INDEX IF NOT EXISTS idx_tenant_integrations_scope
  ON tenant_integrations(tenant_id, workspace_id, status, updated_at DESC);

CREATE TABLE IF NOT EXISTS tenant_custom_api_keys (
  tenant_id TEXT NOT NULL REFERENCES tenants(id),
  workspace_id TEXT NOT NULL REFERENCES workspaces(id),
  integration_slug TEXT NOT NULL,
  label TEXT NOT NULL,
  key_ref TEXT NOT NULL,
  masked_key TEXT NOT NULL,
  status TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (tenant_id, workspace_id, integration_slug)
);

CREATE INDEX IF NOT EXISTS idx_tenant_custom_api_keys_scope
  ON tenant_custom_api_keys(tenant_id, workspace_id, updated_at DESC);

ALTER TABLE IF EXISTS tenant_integrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS tenant_custom_api_keys ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS p_tenant_integrations_scope ON tenant_integrations;
CREATE POLICY p_tenant_integrations_scope ON tenant_integrations
  USING (
    tenant_id = current_setting('app.tenant_id', true)
    AND workspace_id = current_setting('app.workspace_id', true)
  )
  WITH CHECK (
    tenant_id = current_setting('app.tenant_id', true)
    AND workspace_id = current_setting('app.workspace_id', true)
  );

DROP POLICY IF EXISTS p_tenant_custom_api_keys_scope ON tenant_custom_api_keys;
CREATE POLICY p_tenant_custom_api_keys_scope ON tenant_custom_api_keys
  USING (
    tenant_id = current_setting('app.tenant_id', true)
    AND workspace_id = current_setting('app.workspace_id', true)
  )
  WITH CHECK (
    tenant_id = current_setting('app.tenant_id', true)
    AND workspace_id = current_setting('app.workspace_id', true)
  );
