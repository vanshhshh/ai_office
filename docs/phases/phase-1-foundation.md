# Phase 1: Foundation

## Engines in Scope
- executive-orchestrator
- universal-intelligence
- multi-agent-orchestrator
- knowledge-graph
- goal-objective-engine
- budget-governor
- human-oversight-console

## Build Targets
- Common agent contract and event schema
- Message bus, registry, and router integration
- Memory adapters (vector + graph stubs)
- Global budget and policy pre-check hooks

## Implemented In This Repository
- Agent framework primitives in `packages/agent-framework/src`
- Memory primitives in `packages/memory-engine/src`
- Phase 1 service logic:
  - `services/executive-layer/executive-orchestrator/src/service.ts`
  - `services/ai-engineering-core/multi-agent-orchestrator/src/service.ts`
  - `services/autonomy-control-layer/goal-objective-engine/src/service.ts`
  - `services/autonomy-control-layer/budget-governor/src/service.ts`
  - `services/autonomy-control-layer/human-oversight-console/src/service.ts`
  - `services/intelligence-evolution-core/knowledge-graph/src/service.ts`
- End-to-end simulation script:

## Exit Criteria
- Core engines can exchange typed events
- Every execution passes through policy + budget checks
- Decisions and KPI stubs are persisted

## Run
