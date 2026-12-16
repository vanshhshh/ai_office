<div align="center">
<img src="https://raw.githubusercontent.com/vanshhshh/vanshhshh/main/assets/ai_office.svg" width="70%" alt="AI Office OS"/>
</div>

![Conceptual architecture](docs/portfolio-architecture.svg)

*Experimental architecture; not a claim of production readiness.*

# AI Office OS

Enterprise-ready monorepo scaffold for a fully autonomous multi-agent AI organization.

## Included
- 38 engine services grouped by business domain
- Multi-tenant SaaS control-plane foundation (tenant/workspace scoped runtime + billing core)
- Composio-powered tenant integration runtime (`packages/composio-integration`, `services/integrations-core`)
- Frontend shells (`frontend`, `executive-console`, `client-portal`)
- Shared packages (`agent-framework`, `memory-engine`, etc.)
- Shared observability plane (`packages/observability-plane`) for OTel traces, metrics, and SLO throttles
- Infra templates (Docker, Kubernetes, Terraform, monitoring)
- Phase-based implementation roadmap

## Quick Start
1. Install `pnpm`.
2. Run `pnpm install`.
3. Start developing by phase from `docs/implementation-phases.md`.
4. SaaS conversion reference: `docs/saas-enterprise-os.md`.

## Validation
- `pnpm build` to compile all apps/packages/services.
- `pnpm test` to run workspace tests.
- `pnpm phase7:autonomous` to run the full tenant-scoped 38-agent autonomy cycle.
- `pnpm autonomy:supervisor` to run continuous unattended autonomous operation loops.
- `pnpm prompt:weekly-auto-upgrade` to auto-apply weekly winning prompt variants.
- `pnpm smoke:live-tenant` to run a staging tenant smoke cycle with real integrations.

## Continuous Autonomous Runtime
Use the supervisor to run cycles continuously across tenants and periodically self-optimize prompts.

Environment controls:
- `AUTONOMY_TENANTS=tenant-alpha:workspace-growth,tenant-beta:workspace-enterprise`
- `AUTONOMY_CONNECTED_TOOLKITS=salesforce,hubspot,slack`
- `AUTONOMY_CYCLE_INTERVAL_SECONDS=900`
- `AUTONOMY_PROMPT_UPGRADE_EVERY_CYCLES=7`
- `AUTONOMY_MAX_CYCLES=100` (omit for effectively unlimited loop)
- `AUTONOMY_DISABLE_EXTERNAL_ACTIONS=false`
- `AUTONOMY_FAIL_FAST=false`

Run:
- `pnpm autonomy:supervisor`

## Composio Setup (Required for real external actions)
1. Create an API key at `https://platform.composio.dev` (Developer -> API Keys).
2. Add it to `.env`:
   - `COMPOSIO_API_KEY=...`
3. Optional:
   - `COMPOSIO_BASE_URL=...` for regional endpoints.
   - `REDIS_URL=redis://localhost:6379` for BullMQ reliability queue.
   - `OTEL_ENABLED=true` to enable OpenTelemetry runtime export.
   - `OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4318` for OTLP collector export.
4. Start integration service:
   - `pnpm --filter @services/integrations-core dev`

## Integrations Core Endpoints
- `GET /integrations/available-toolkits`
- `POST /integrations/initiate-connect`
- `GET /integrations/callback`
- `GET /integrations/my-connections`
- `GET /integrations/overview`
- `POST /integrations/reconnect`
- `GET /integrations/job-queue-monitoring`
- `GET /integrations/observability-slo`
- `GET /integrations/fallback-slo`
- `DELETE /integrations/disconnect`
- `POST /integrations/custom-api-keys`
- `GET /integrations/custom-api-keys`
- `DELETE /integrations/custom-api-keys`
- `POST /integrations/mcp-export`

## Onboarding and Realtime Control Plane
- New onboarding wizard route: `/onboarding`
  - signup/login session bootstrap
  - workspace creation
  - connect 2-3 apps
  - set first goal + budget
  - run demo cycle
- New connected apps overview route: `/control-plane/integrations-overview`
  - health badges
  - last action telemetry
  - reconnect and disconnect actions
- New realtime cycle viewer route: `/control-plane/cycle-viewer`
  - websocket topic format: `cycle.<sessionId>`
  - event types: `progress`, `agent_log`, `completed`

## Frontend Migration Guide (Next.js 16)
`apps/frontend` is now a real Next.js 16 App Router application (React 19, Tailwind v4, shadcn-style source components, Zustand stores, middleware auth guard, websocket+SSE realtime).

### Run frontend only
1. Install dependencies:
   - `pnpm install`
2. Configure `.env` (or `.env.local`) with:
   - `NEXT_PUBLIC_API_BASE_URL=http://localhost:4000`
   - `NEXT_PUBLIC_WS_URL=ws://localhost:3030/frontend-events`
   - `NEXT_PUBLIC_SSE_URL=http://localhost:3030/frontend-events/sse`
3. Start app:
   - `pnpm --filter @apps/frontend dev`
4. Build:
   - `pnpm --filter @apps/frontend build`
5. Run tests:
   - `pnpm --filter @apps/frontend test`

### Switching from old renderer
- Removed legacy files:
  - `apps/frontend/src/main.ts`
  - `apps/frontend/src/routes.ts`
  - `apps/frontend/lib/render.ts`
- Legacy paths now redirect into `/control-plane/*`.
- Production path uses live API + middleware-scoped tenant/workspace headers.

## Live External Integrations Status
- Real Composio-backed actions:
  - Revenue/marketing/finance: `lead-intelligence`, `outreach-communication`, `sales-execution`, `content-social`, `paid-ads`, `finance-billing`
  - Product/developer: `fullstack-dev`, `devops-reliability`, `performance-security`, `ai-engineering`
  - Creative/brand: `design-ux`, `multimedia-creation`, `brand-identity`
  - Operations/HR/supply: `business-operations`, `hr-talent`, `supply-chain`
  - Industry starters: `trade-logistics`, `hospitality-management`
- Newly added high-value toolkit coverage:
  - `supabase`, `shopify`, `cloudbeds` surfaced in integration catalogs and agent toolkit mappings
- All above agents now enforce before external execution:
  - tenant/workspace scoped active connection checks
  - per-tenant per-action rate limiting
  - budget governor pre-checks and spend commit
  - tenant-scoped BullMQ queueing with retries, priority, and DLQ
  - immutable audit + knowledge-graph decision/outcome logging
  - human-oversight escalation and hard-block when no active connection exists

## Observability SLOs
- Metrics exported:
  - `action_success_rate`, `error_rate`, `mean_cycle_time_seconds`
  - `cycle_duration`, `cost_spend`, queue counters (`queue_jobs_*`)
- Auto-throttle:
  - If `error_rate > 15%`, non-critical agents are auto-paused.
- Sample Grafana dashboard:
  - `docs/observability/grafana-autonomy-slos.json`

## Monorepo Layout
- `apps/`: web applications and consoles
- `services/`: autonomous engine microservices
- `packages/`: shared runtime packages
- `shared/`: cross-service contracts/prompts/types
- `infra/`: deployment and ops assets
- `docs/`: architecture, protocol, autonomy rules, phases
