-- 005_workspace_execution_auth.sql
-- Auth + workspace agent configuration + execution tracking for SaaS control plane.

CREATE TABLE IF NOT EXISTS app_users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  display_name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS workspace_memberships (
  tenant_id TEXT NOT NULL REFERENCES tenants(id),
  workspace_id TEXT NOT NULL REFERENCES workspaces(id),
  user_id TEXT NOT NULL REFERENCES app_users(id),
  roles TEXT[] NOT NULL DEFAULT ARRAY['workspace_viewer']::TEXT[],
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (tenant_id, workspace_id, user_id)
);

CREATE TABLE IF NOT EXISTS workspace_agent_configs (
  tenant_id TEXT NOT NULL REFERENCES tenants(id),
  workspace_id TEXT NOT NULL REFERENCES workspaces(id),
  agent_id TEXT NOT NULL,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  autonomy_level INT NOT NULL,
  allowed_actions TEXT[] NOT NULL DEFAULT '{}'::TEXT[],
  capabilities TEXT[] NOT NULL DEFAULT '{}'::TEXT[],
  execution_type TEXT NOT NULL,
  department TEXT NOT NULL,
  description TEXT NOT NULL,
  monthly_budget NUMERIC NOT NULL,
  run_cost NUMERIC NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (tenant_id, workspace_id, agent_id)
);

CREATE TABLE IF NOT EXISTS execution_jobs (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id),
  workspace_id TEXT NOT NULL REFERENCES workspaces(id),
  agent_id TEXT NOT NULL,
  objective_id TEXT NOT NULL,
  prompt TEXT NOT NULL,
  execution_type TEXT NOT NULL,
  queue_job_id TEXT,
  status TEXT NOT NULL,
  run_cost NUMERIC NOT NULL DEFAULT 0,
  spent_budget NUMERIC NOT NULL DEFAULT 0,
  progress_pct INT NOT NULL DEFAULT 0,
  error_message TEXT,
  result_payload JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_workspace_memberships_user
  ON workspace_memberships(user_id, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_workspace_agent_configs_scope
  ON workspace_agent_configs(tenant_id, workspace_id, enabled, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_execution_jobs_scope
  ON execution_jobs(tenant_id, workspace_id, status, updated_at DESC);

ALTER TABLE IF EXISTS workspace_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS workspace_agent_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS execution_jobs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS p_workspace_memberships_scope ON workspace_memberships;
CREATE POLICY p_workspace_memberships_scope ON workspace_memberships
  USING (
    tenant_id = current_setting('app.tenant_id', true)
    AND workspace_id = current_setting('app.workspace_id', true)
  )
  WITH CHECK (
    tenant_id = current_setting('app.tenant_id', true)
    AND workspace_id = current_setting('app.workspace_id', true)
  );

DROP POLICY IF EXISTS p_workspace_agent_configs_scope ON workspace_agent_configs;
CREATE POLICY p_workspace_agent_configs_scope ON workspace_agent_configs
  USING (
    tenant_id = current_setting('app.tenant_id', true)
    AND workspace_id = current_setting('app.workspace_id', true)
  )
  WITH CHECK (
    tenant_id = current_setting('app.tenant_id', true)
    AND workspace_id = current_setting('app.workspace_id', true)
  );

DROP POLICY IF EXISTS p_execution_jobs_scope ON execution_jobs;
CREATE POLICY p_execution_jobs_scope ON execution_jobs
  USING (
    tenant_id = current_setting('app.tenant_id', true)
    AND workspace_id = current_setting('app.workspace_id', true)
  )
  WITH CHECK (
    tenant_id = current_setting('app.tenant_id', true)
    AND workspace_id = current_setting('app.workspace_id', true)
  );
