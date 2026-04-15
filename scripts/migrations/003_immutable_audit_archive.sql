-- 003_immutable_audit_archive.sql
-- WORM-oriented immutable hash-chain archive table.

CREATE TABLE IF NOT EXISTS immutable_audit_archive (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id),
  workspace_id TEXT NOT NULL REFERENCES workspaces(id),
  objective_id TEXT NOT NULL,
  event_id TEXT NOT NULL,
  payload_hash TEXT NOT NULL,
  previous_hash TEXT NOT NULL,
  chain_hash TEXT NOT NULL,
  object_key TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (tenant_id, workspace_id, event_id)
);

CREATE INDEX IF NOT EXISTS idx_immutable_audit_scope
  ON immutable_audit_archive(tenant_id, workspace_id, created_at DESC);

ALTER TABLE IF EXISTS immutable_audit_archive ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS p_immutable_audit_scope ON immutable_audit_archive;
CREATE POLICY p_immutable_audit_scope ON immutable_audit_archive
  USING (
    tenant_id = current_setting('app.tenant_id', true)
    AND workspace_id = current_setting('app.workspace_id', true)
  )
  WITH CHECK (
    tenant_id = current_setting('app.tenant_id', true)
    AND workspace_id = current_setting('app.workspace_id', true)
  );
