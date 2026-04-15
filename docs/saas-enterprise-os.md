# SaaS Enterprise OS Blueprint

This repository now supports a multi-tenant SaaS operating model for AI Office OS.

## Isolation Strategy
- Active strategy: `Option A` shared database with strict row-level tenant scope.
- Mandatory scope keys on every operational record:
  - `tenant_id`
  - `workspace_id`
  - `agent_id` (where applicable)

## Production Cores

### 1. AI Runtime Core
- `packages/agent-framework` now includes tenant/workspace-aware:
  - agent registry
  - message bus scoping
  - execution guard extensions (token and concurrency controls)

### 2. Memory and Knowledge Core
- `packages/memory-engine` now exposes tenant-scoped methods for:
  - vector namespaces
  - graph scopes
  - session memory
  - knowledge entries
- Cross-tenant retrieval mixing is blocked by namespace filtering.

### 3. Billing and Metering Core
- New service: `services/operations-finance-engine/saas-billing-core`
- Capabilities:
  - subscription and plan modeling (`starter`, `growth`, `enterprise`)
  - usage metering (`llm_tokens`, `api_calls`, `ads_spend`, `external_api_calls`, `storage_gb_hours`)
  - hard throttling by plan limits
  - overage estimation and bill preview
  - Stripe customer linkage point

### 4. Security and Governance Core
- `security-zero-trust` now includes:
  - tenant role assignment primitives
  - tenant encryption key registry metadata
  - agent permission scopes
  - admin override path for emergency controls
- `audit-risk-intelligence` events are tenant/workspace scoped.

### 5. Control Plane UI
- `apps/frontend` now includes control-plane routes:
  - `/control-plane`
  - `/control-plane/goals-kpis`
  - `/control-plane/budget-controls`
  - `/control-plane/memory-explorer`
  - `/control-plane/logs-audit`
  - `/control-plane/billing`
  - `/control-plane/autonomy-levels`

## Data Contract Baseline
See `scripts/migrations/001_saas_multitenant_schema.sql` for tenant-scoped schema baseline.

## Completed SaaS Hardening
1. Tenant-aware auth middleware + gateway policy enforcement:
   - `packages/gateway-middleware`
   - `services/infrastructure-core/api-gateway`
2. Shared DB row-level security and scoped persistence adapters:
   - `scripts/migrations/002_saas_rls_policies.sql`
   - `packages/persistence-backplane`
3. Stripe webhook ingestion for billing events:
   - `invoice.paid`
   - `invoice.payment_failed`
   - `customer.subscription.updated`
   - implemented in `services/operations-finance-engine/saas-billing-core/src/stripe-webhooks.ts`
4. Immutable audit backend with hash chain + WORM writer abstraction:
   - `services/governance-risk-engine/audit-risk-intelligence/src/immutable-archive.ts`
   - `scripts/migrations/003_immutable_audit_archive.sql`

## Next Enterprise Steps
1. Connect managed providers (Postgres/Redis/Vector/Graph) using production credentials and network controls.
2. Add metering reconciliation and anomaly detection pipeline.
3. Add cloud KMS-backed key management for per-tenant encryption material.
4. Add automated retention/legal-hold lifecycle policies to the WORM archive bucket.
