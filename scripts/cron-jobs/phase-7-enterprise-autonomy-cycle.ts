import { runEnterpriseAutonomyCycle } from '../../services/executive-layer/executive-orchestrator/src/service';

async function run(): Promise<void> {
  const baseConnected = process.env.PHASE7_CONNECTED_TOOLKITS
    ? process.env.PHASE7_CONNECTED_TOOLKITS.split(',')
        .map((item) => item.trim())
        .filter((item) => item.length > 0)
    : [];
  const disableExternalActions = false;

  const tenants = [
    {
      tenantId: 'tenant-alpha',
      workspaceId: 'workspace-growth'
    },
    {
      tenantId: 'tenant-beta',
      workspaceId: 'workspace-enterprise'
    }
  ];

  const cycles = [];
  for (const scope of tenants) {
    const cycle = await runEnterpriseAutonomyCycle({
      tenantId: scope.tenantId,
      workspaceId: scope.workspaceId,
      connectedToolkits: baseConnected,
      disableExternalActions
    });
    cycles.push({
      tenantId: scope.tenantId,
      workspaceId: scope.workspaceId,
      totals: cycle.totals,
      portfolioScore: cycle.portfolioScore,
      recommendations: cycle.recommendations.length,
      realExternalActions: cycle.totals.realExternalActions,
      fallbackExternalActions: cycle.totals.fallbackExternalActions
    });
  }

  const fallbackTotal = cycles.reduce(
    (sum, cycle) => sum + cycle.fallbackExternalActions,
    0
  );
  if (fallbackTotal > 0) {
    throw new Error(
      `phase7 run produced ${fallbackTotal} fallback external actions`
    );
  }

  console.log(
    JSON.stringify(
      {
        status: 'ok',
        phase: 'phase-7-enterprise-autonomy',
        disableExternalActions,
        connectedToolkits: baseConnected,
        cycles
      },
      null,
      2
    )
  );
}

run().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(
    JSON.stringify(
      {
        status: 'failed',
        phase: 'phase-7-enterprise-autonomy',
        error: message
      },
      null,
      2
    )
  );
  process.exit(1);
});
