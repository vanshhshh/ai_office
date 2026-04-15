# Migrations

Apply migrations in order for SaaS multi-tenancy, RLS isolation, and immutable audit storage.

## Files
- `001_saas_multitenant_schema.sql`: tenant/workspace scoped base schema.
- `002_saas_rls_policies.sql`: row-level security policies bound to session scope.
- `003_immutable_audit_archive.sql`: immutable hash-chain archive table plus RLS.
- `004_tenant_integrations.sql`: tenant integration state + custom API key refs with RLS.
- `005_workspace_execution_auth.sql`: app users, workspace memberships, workspace agent configs, execution job tracking + RLS.
- `006_toolkit_criticality_overrides.sql`: tenant/workspace toolkit criticality override store with RLS.

## Apply (Postgres)
```bash
psql "$DATABASE_URL" -f scripts/migrations/001_saas_multitenant_schema.sql
psql "$DATABASE_URL" -f scripts/migrations/002_saas_rls_policies.sql
psql "$DATABASE_URL" -f scripts/migrations/003_immutable_audit_archive.sql
psql "$DATABASE_URL" -f scripts/migrations/004_tenant_integrations.sql
psql "$DATABASE_URL" -f scripts/migrations/005_workspace_execution_auth.sql
psql "$DATABASE_URL" -f scripts/migrations/006_toolkit_criticality_overrides.sql
```

## RLS Session Scope
Application connections must set both values before scoped queries:

```sql
select set_config('app.tenant_id', 'tenant-123', true);
select set_config('app.workspace_id', 'workspace-abc', true);
```

`packages/persistence-backplane` provides `withRlsScope(...)` to apply this pattern.
