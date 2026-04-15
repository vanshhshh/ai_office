# Agent Protocol

This protocol defines how engines communicate, report decisions, and persist traceability in AI Office OS.

## Required Event Lifecycle
Each objective should emit, in order where applicable:
- `task_received`
- `policy_checked`
- `budget_checked`
- `goal_checked`
- `task_executed` or `task_blocked`
- `kpi_recorded`
- `orchestrator_reported`

## Event Schema
Canonical event shape used by `packages/agent-framework/src/event-system.ts`:
- `tenantId`: tenant scope
- `workspaceId`: workspace scope
- `type`: lifecycle event type
- `agentId`: emitting engine ID
- `objectiveId`: associated objective or goal ID
- `data`: structured payload (decision details, metrics, guardrail outcomes)
- `timestamp`: ISO-8601 event timestamp

## Decision Log Schema
Decision/outcome persistence used by `knowledge-graph` service:
- Decision record:
  - `id`
  - `tenantId`
  - `workspaceId`
  - `agentId`
  - `objectiveId`
  - `engineId`
  - `summary`
  - `estimatedCost`
  - `timestamp`
- Outcome record:
  - `tenantId`
  - `workspaceId`
  - `agentId`
  - `decisionId`
  - `objectiveId`
  - `success`
  - `kpiDelta`
  - `note`
  - `timestamp`
- Relation record:
  - `tenantId`
  - `workspaceId`
  - `agentId`
  - `from`
  - `to`
  - `relation`
  - `timestamp`

## Guardrail Contract
Before any execution-side spend/action:
1. Compliance check (`compliance-legal`)
2. Zero-trust access check (`security-zero-trust`)
3. Budget check (`budget-governor`)
4. Oversight check (`human-oversight-console`)

Any failed check should emit `task_blocked` and must not commit spend.

## Tenant Isolation Contract
- All API/service calls must carry `tenant_id` and `workspace_id`.
- Agent actions that mutate resources must also include `agent_id`.
- Memory retrieval, message bus dispatch, and budget checks must enforce scope matching.
- Cross-tenant data joins are not allowed in runtime paths.

## KPI Contract
- KPIs are recorded through `goal-objective-engine` using comparator-based goals (`gte`/`lte`)
- Status transitions: `active`, `at_risk`, `completed`, `paused`
- Phase simulations write KPI deltas to knowledge graph and append lifecycle events

## Support for Self-Optimization
Phase 5 introduces a two-step KPI cycle:
- `initialKpiValue`: baseline system score
- `optimizationLift`: expected lift from generated recommendations
- `finalKpiValue`: value committed to goal tracker

This allows explicit tracking of optimization impact per cycle.
