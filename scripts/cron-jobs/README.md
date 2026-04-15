# Cron jobs

- `phase7:autonomous` -> full 38-agent enterprise autonomy cycle.
- `prompt:weekly-auto-upgrade` -> weekly A/B prompt winner auto-apply flow.
- `smoke:live-tenant` -> staging tenant smoke cycle with real integrations.

## Phase 7 Env Controls
- `PHASE7_CONNECTED_TOOLKITS` (comma-separated toolkit slugs)

## Weekly Prompt Upgrade Env Controls
- `PROMPT_UPGRADE_TENANT_ID`
- `PROMPT_UPGRADE_WORKSPACE_ID`
- `PROMPT_UPGRADE_APPLIED_BY`

## Live Smoke Env Controls
- `SMOKE_TEST_TENANT_ID`
- `SMOKE_TEST_WORKSPACE_ID`
- `SMOKE_TEST_CONNECTED_TOOLKITS`
- `SMOKE_TEST_DISABLE_EXTERNAL_ACTIONS`
- `SMOKE_TEST_ALLOW_SLO_FAILURES`
