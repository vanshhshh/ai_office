# @apps/client-portal

Client-facing workflow surface for request intake, tracking, and service health status.

## Runtime Modules
- `src/requests.ts`: in-memory request lifecycle (create/list/get/update).
- `src/status.ts`: backlog-based service health evaluation.
- `src/routes.ts`: dashboard, requests, status, and settings renderers.
- `src/main.ts`: route bootstrap entrypoint.

## Routes
- `/`
- `/dashboard`
- `/agents` (request list)
- `/analytics` (service status)
- `/settings`
- `/requests`
- `/status`

## Environment Variables
- `CLIENT_PORTAL_ROUTE`: bootstrap route (default `/dashboard`).
- `CLIENT_PORTAL_MODE`: settings mode indicator (default `live`).

## Commands
- `npm run dev`
- `npm run build`
- `npm run test`
