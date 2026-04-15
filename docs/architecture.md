# Architecture

AI Office OS is a monorepo for a self-governing multi-agent enterprise operating system with a multi-tenant SaaS control plane.

## Core Layers
- Executive + orchestration:
  - `executive-orchestrator`
  - `multi-agent-orchestrator`
- External integrations:
  - `integrations-core`
  - `packages/composio-integration`
- Autonomy controls:
  - `goal-objective-engine`
  - `budget-governor`
  - `human-oversight-console`
- Memory and knowledge:
  - `knowledge-graph`
  - `packages/memory-engine`
- Agent runtime:
  - `packages/agent-framework`
- SaaS billing and metering:
  - `saas-billing-core`

## Multi-Tenant Model
- Isolation strategy: shared DB with strict scoping (`tenant_id`, `workspace_id`, `agent_id`).
- Every operational record and runtime event must be scoped.
- Memory retrieval and graph traversal are namespace-scoped per tenant workspace.
- Budget, goals, billing, audit, and policy enforcement are tenant-aware.
- Integration connections and custom API keys are scoped in `tenant_integrations` and `tenant_custom_api_keys` (RLS protected).

## Composio Integration Runtime
- `packages/composio-integration` provides:
  - SDK singleton (`composio-client.ts`)
  - Tenant tool loader (`tool-loader.ts`)
  - Connection manager (`connection-manager.ts`)
  - Active connection resolution + tenant action rate limiting
- Tenant user mapping:
  - `userId = tenant_${tenantId}`
- `services/integrations-core` handles:
  - toolkit discovery
  - OAuth initiation
  - callback reconciliation
  - tenant connection listing
  - connected-app overview health surface (`/integrations/overview`)
  - reconnect workflow (`/integrations/reconnect`)
  - disconnect
  - custom API key references (masked, key-ref only, no raw secret persistence)
  - MCP export for agent runtimes preferring MCP.
  - shared action-runner helpers for tenant-scoped connection checks and throttling.

## Onboarding and Control Plane UX
- Frontend onboarding route:
  - `/onboarding`
  - step flow: signup -> workspace -> connect tools -> first goal/budget -> demo cycle
- Connected apps reliability widget:
  - `/control-plane/integrations-overview`
  - includes health badge, connection status, last action summary, reconnect/disconnect controls
- Realtime cycle viewer:
  - `/control-plane/cycle-viewer`
  - websocket topic format: `cycle.<sessionId>`
  - events: `progress`, `agent_log`, `fallback_alert`, `completed`

## Incremental Integration Expansion
- Newly surfaced high-value toolkits across catalogs and control-plane widgets:
  - `supabase`
  - `shopify`
  - `cloudbeds`
  - existing: `bamboohr`, `quickbooks`, `shippo`
- Agent wiring updates:
  - `supply-chain` now supports inventory sync via `shopify` / `supabase` in addition to sheets/airtable.
  - `hospitality-management` now supports reservation execution via `cloudbeds`.
  - `fullstack-dev` toolkit hints now include `supabase` for DB/auth/storage workflows.

## Agent External Action Injection
- `packages/agent-framework/src/composio-tool-provider.ts` resolves tenant-scoped tools.
- `execution-engine.ts` enforces toolkit eligibility and retries before external actions.
- `autonomy-levels.ts` encodes engine-to-toolkit dependencies for:
  - outreach-communication
  - paid-ads
  - lead-intelligence
  - sales-execution
  - content-social
  - finance-billing
  - fullstack-dev
  - devops-reliability
  - performance-security
  - ai-engineering
  - design-ux
  - multimedia-creation
  - brand-identity
  - business-operations
  - hr-talent
  - supply-chain
  - trade-logistics
  - hospitality-management
- `multi-agent-orchestrator` can hydrate external tool context before assignment finalization.

## Live External Integrations Status
- Composio live-action engines:
  - Revenue/marketing/finance core loop
  - Product/developer loop
  - Creative/brand loop
  - Operations/HR/supply loop
  - Logistics/hospitality starter loop
- Each real-action service now follows the same execution pattern:
  - `checkBudget(...)` gate
  - `enforceTenantActionRateLimit(...)`
  - `resolveActiveToolkitConnection(...)`
  - escalation via `human-oversight-console` when connection is missing
  - execution via `executeToolForTenant(...)`
  - decision/outcome persistence to knowledge graph
  - immutable audit append per action

## Engine Domains
- Revenue & Marketing loops
- Product & Development delivery
- Creative & Brand production
- Operations, Finance, Governance, Risk
- Industry adaptation packs
- Intelligence evolution and scale operations

## Closed-Loop Runtime
1. Objective creation and routing
2. Policy, access, budget, and oversight checks
3. Engine execution and spend commit
4. KPI recording and goal status update
5. Decision/outcome persistence to knowledge graph
6. Weekly performance evaluation and optimization recommendations

## Enterprise Autonomy Cycle
- `executive-orchestrator` now exposes a tenant-scoped `runEnterpriseAutonomyCycle(...)`.
- The cycle registers all 38 agents, runs bounded execution per agent, and enforces:
  - autonomy-level boundaries
  - budget governance
  - oversight checks
  - toolkit eligibility for external actions
- Each cycle emits:
  - decision/outcome links to the knowledge graph
  - immutable audit events
  - performance evaluations, regression alerts, and optimization recommendations
  - real vs persistent-fallback external action totals per tenant/workspace run

## Reliability Queue Plane
- External actions execute through tenant/workspace BullMQ queues (`packages/job-queue`).
- Queue policy includes exponential backoff retries (3-5 attempts), priority lanes, and tenant DLQ.
- Queue failure path escalates to oversight, marks linked goals at-risk when available, and records immutable audit events.
- Queue monitoring is available from integrations-core (`/integrations/job-queue-monitoring`).

## Observability Plane
- `packages/observability-plane` provides a shared OpenTelemetry runtime using `@opentelemetry/sdk-node`.
- Export mode:
  - OTLP (`OTEL_EXPORTER_OTLP_ENDPOINT`) when configured
  - console exporter fallback when OTLP endpoint is not provided
- Instrumented scopes:
  - enterprise autonomy cycle execution
  - BullMQ queue enqueue/process/fail/stall events
  - Composio external action execution path
  - persistent fallback writes
  - knowledge-graph write operations
- Tenant-scoped attributes included on spans/metrics:
  - `tenant_id`, `workspace_id`, `agent_id`, `goal_id`, `action_type`, `toolkit_slug`, `execution_mode`
- SLO metrics and thresholds:
  - `action_success_rate` target `> 95%`
  - `fallback_rate` target `< 10%`
  - `mean_cycle_time_seconds` target `< 300s`
  - auto-throttle non-critical agents when `fallback_rate > 20%` or `error_rate > 15%`
- SLO snapshot endpoint:
  - `/integrations/observability-slo`
- Dashboard template:
  - `docs/observability/grafana-autonomy-slos.json`

## Implemented Simulation Programs

## Runtime Characteristics
- Bounded autonomy levels (1-4)
- KPI-driven objective evaluation
- Budget ceilings and spend traces
- Tenant/workspace scoped execution guards
- Per-tenant usage metering with hard throttles
- Oversight emergency gates
- Risk-scored audit events and escalation support
- Self-optimization loop via regression detection + upgrade proposals

## Tenant Criticality Overrides
- `agent-framework` now supports tenant/workspace-scoped toolkit criticality overrides.
- Override APIs:
  - `upsertToolkitCriticalityOverride(...)`
  - `listToolkitCriticalityOverrides(...)`
  - `removeToolkitCriticalityOverride(...)`
  - `hydrateToolkitCriticalityOverrides(...)`
- Persistence-ready via `toolkit_criticality_overrides` table and Postgres adapter.
- Health checks and execution guards can evaluate criticality using tenant overrides.

## Weekly Prompt Auto-Apply
- `prompt-intelligence` exposes weekly auto-upgrade flow:
  - `runWeeklyPromptAutoUpgrade(...)`
  - runs A/B evaluation
  - chooses winner (deterministic tie-breaker)
  - auto-applies winning variant to agent-framework prompt variant registry
- Cron entry:
  - `scripts/cron-jobs/weekly-prompt-auto-upgrade.ts`
- Applied variants are queryable from agent-framework registry per tenant/workspace/agent/prompt key.

## Security and Compliance Additions
- Fallback compliance snapshot endpoint:
  - `/integrations/fallback-slo`
  - metrics: `fallbackRate`, `recoveryTimeMinutes`, `criticalConnectionUptimePct`
- Live tenant smoke-test cron:
  - `scripts/cron-jobs/live-tenant-smoke-test.ts`
  - validates 38-agent cycle, KG writes, audit events, queue health, fallback SLO status
- Startup guardrails:
  - strict runtime rejects development/self-host bypass flags
  - startup health checks verify DB, Redis, Stripe, and OpenAI providers

## Current State
- All five phase simulations run successfully end-to-end
- Phases 1-4 complete in default simulation paths
- Phase 5 completes with explicit optimization lift while still surfacing elevated risk signals when present
- SaaS phase foundation implemented (tenant scope primitives + billing core + control-plane modules)
