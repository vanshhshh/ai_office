# @apps/executive-console

Executive control surface for portfolio, policy, and budget guardrail monitoring.

## Runtime Modules
- `src/dashboard.ts`: executive KPI snapshot and policy decision rendering.
- `src/budget-view.ts`: budget utilization and status evaluation.
- `src/policy-gates.ts`: decision framework (`allow`, `review`, `deny`).
- `src/routes.ts`: route registry and HTML route renderer.

## Routes
- `/`
- `/dashboard`
- `/budget`
- `/policy`
- `/settings`

## Environment Variables
- `EXEC_CONSOLE_ROUTE`: bootstrap route (default `/dashboard`).
- `EXEC_CONSOLE_MODE`: settings mode indicator (default `live`).

## Commands
- `npm run dev`
- `npm run build`
- `npm run test`
