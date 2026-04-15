import { runEnterpriseAutonomyCycle } from '../../services/executive-layer/executive-orchestrator/src/service';
import {
  getObjectiveTimelineScoped,
  listDecisionRecords
} from '../../services/intelligence-evolution-core/knowledge-graph/src/service';
import { listAuditEvents } from '../../services/governance-risk-engine/audit-risk-intelligence/src/service';
import {
  fallbackComplianceSloMonitoring,
  jobQueueMonitoring
} from '../../services/integrations-core/src/service';

function parseToolkits(value: string | undefined): string[] {
  if (!value) {
    return [];
  }

  return value
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

async function run(): Promise<void> {
  const tenantId = process.env.SMOKE_TEST_TENANT_ID ?? 'tenant-staging';
  const workspaceId = process.env.SMOKE_TEST_WORKSPACE_ID ?? 'workspace-staging';
  const connectedToolkits = parseToolkits(process.env.SMOKE_TEST_CONNECTED_TOOLKITS);
  const disableExternalActions = process.env.SMOKE_TEST_DISABLE_EXTERNAL_ACTIONS === 'true';
  const allowSloFailures = process.env.SMOKE_TEST_ALLOW_SLO_FAILURES === 'true';
  const enforceFallbackRateSlo = process.env.SMOKE_TEST_ENFORCE_FALLBACK_RATE_SLO === 'true';

  const cycle = await runEnterpriseAutonomyCycle({
    tenantId,
    workspaceId,
    connectedToolkits,
    disableExternalActions
  });

  if (cycle.results.length !== 38) {
    throw new Error(`Smoke test failed: expected 38 agent results, received ${cycle.results.length}`);
  }

  const decisions = listDecisionRecords({
    tenantId,
    workspaceId
  });
  if (decisions.length === 0) {
    throw new Error('Smoke test failed: no knowledge-graph decisions were recorded');
  }

  const timelineChecks = cycle.results.slice(0, 5).map((result) => {
    const timeline = getObjectiveTimelineScoped(result.objectiveId, {
      tenantId,
      workspaceId
    });
    return {
      objectiveId: result.objectiveId,
      decisions: timeline.decisions.length,
      outcomes: timeline.outcomes.length,
      relations: timeline.relations.length
    };
  });

  const auditEvents = listAuditEvents(undefined, {
    tenantId,
    workspaceId
  });
  if (auditEvents.length === 0) {
    throw new Error('Smoke test failed: no audit events were recorded');
  }

  const compliance = await fallbackComplianceSloMonitoring({
    tenantId,
    workspaceId
  });
  const queue = await jobQueueMonitoring({
    tenantId,
    workspaceId
  });

  const fallbackRateFailed = compliance.status.fallbackRate === 'fail';
  const complianceFailed =
    compliance.status.recoveryTime === 'fail' ||
    compliance.status.criticalConnectionUptime === 'fail' ||
    (enforceFallbackRateSlo && fallbackRateFailed);

  if (complianceFailed && !allowSloFailures) {
    throw new Error(
      `Smoke test failed: fallback compliance SLOs are failing (${JSON.stringify(compliance.status)})`
    );
  }

  console.log(
    JSON.stringify(
      {
        status: 'ok',
        phase: 'live-tenant-smoke-test',
        tenantId,
        workspaceId,
        disableExternalActions,
        connectedToolkits,
        enforceFallbackRateSlo,
        cycleTotals: cycle.totals,
        decisionCount: decisions.length,
        auditEventCount: auditEvents.length,
        timelineChecks,
        warnings:
          fallbackRateFailed && !enforceFallbackRateSlo
            ? [
                'fallbackRate SLO is currently failing, but this smoke test allows it unless SMOKE_TEST_ENFORCE_FALLBACK_RATE_SLO=true'
              ]
            : [],
        fallbackCompliance: compliance,
        queueMonitoring: queue
      },
      null,
      2
    )
  );
}

run().catch((error) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(
    JSON.stringify(
      {
        status: 'failed',
        phase: 'live-tenant-smoke-test',
        error: message
      },
      null,
      2
    )
  );
  process.exit(1);
});
