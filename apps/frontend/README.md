# @apps/frontend (Next.js 16 App Router)

Production multi-tenant control plane for AI Office OS.

## Architecture
- Next.js 16 App Router + React 19.
- Server Components by default, client components for interactive workflows.
- Tailwind CSS v4 + shadcn-style source components.
- Dark mode via `next-themes` with theme toggle.
- Zustand stores (`persist` + `devtools`) for agents, integrations, and cycle viewer state.
- Realtime transport: WebSocket with reconnect/backoff + SSE fallback.
- Middleware-enforced tenant/workspace scope headers (`x-tenant-id`, `x-workspace-id`).

## Route Map
### Public
- `/` enterprise marketing landing
- `/marketplace` live 38-agent marketplace
- `/auth` signup/login and tenant/workspace bootstrap
- `/onboarding` redirect to `/auth`

### Protected control plane
- `/control-plane`
- `/control-plane/dashboard`
- `/control-plane/agents`
- `/control-plane/agents/executive`
- `/control-plane/agents/revenue`
- `/control-plane/agents/marketing`
- `/control-plane/agents/product`
- `/control-plane/agents/ai-core`
- `/control-plane/analytics`
- `/control-plane/autonomy-control`
- `/control-plane/integrations`
- `/control-plane/integrations/callback`
- `/control-plane/integrations-overview`
- `/control-plane/cycle-viewer`
- `/control-plane/goals-kpis`
- `/control-plane/budget-controls`
- `/control-plane/memory-explorer`
- `/control-plane/logs-audit`
- `/control-plane/billing`
- `/control-plane/autonomy-levels`
- `/settings`

### Compatibility redirects (legacy paths)
- `/dashboard` -> `/control-plane/dashboard`
- `/agents/*` -> `/control-plane/agents/*`
- `/analytics` -> `/control-plane/analytics`
- `/autonomy-control` -> `/control-plane/autonomy-control`

## Environment Variables
- `NEXT_PUBLIC_API_BASE_URL`: API base URL (`http://localhost:3000/api` for same-app deployment).
- `NEXT_PUBLIC_REFRESH_INTERVAL_MS`: polling interval.
- `NEXT_PUBLIC_REALTIME`: `true`/`false`.
- `NEXT_PUBLIC_WS_URL`: websocket endpoint.
- `NEXT_PUBLIC_SSE_URL`: optional SSE endpoint.
- `NEXT_PUBLIC_CURRENCY`: `INR` or `USD`.
- Auth cookie expected by middleware: `ao_auth_token` (JWT with tenant/workspace claims preferred).

## Commands
- `pnpm --filter @apps/frontend dev`
- `pnpm --filter @apps/frontend build`
- `pnpm --filter @apps/frontend start`
- `pnpm --filter @apps/frontend test`
- `pnpm --filter @apps/frontend lint`

## Migration Notes
- Legacy renderer files (`src/main.ts`, `src/routes.ts`, string-template shell) were removed.
- Old pages are now React App Router pages with metadata/loading/error boundaries.
