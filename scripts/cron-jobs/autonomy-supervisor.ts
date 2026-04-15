import { runEnterpriseAutonomyCycle } from '../../services/executive-layer/executive-orchestrator/src/service';
import {
  fallbackComplianceSloMonitoring,
  jobQueueMonitoring
} from '../../services/integrations-core/src/service';
import { runWeeklyPromptAutoUpgrade } from '../../services/ai-engineering-core/prompt-intelligence/src/service';

type TenantScope = {
  tenantId: string;
  workspaceId: string;
};

type SupervisorConfig = {
  tenants: TenantScope[];
  connectedToolkits: string[];
  disableExternalActions: boolean;
  cycleIntervalMs: number;
  maxCycles: number;
  promptUpgradeEveryCycles: number;
  failFast: boolean;
};

const DEFAULT_TENANTS: TenantScope[] = [
  { tenantId: 'tenant-alpha', workspaceId: 'workspace-growth' },
  { tenantId: 'tenant-beta', workspaceId: 'workspace-enterprise' }
];

function parseBool(value: string | undefined, defaultValue: boolean): boolean {
  if (!value) {
    return defaultValue;
  }

  const normalized = value.trim().toLowerCase();
  return normalized === '1' || normalized === 'true' || normalized === 'yes';
}

function parsePositiveInt(value: string | undefined, fallback: number): number {
  if (!value) {
    return fallback;
  }

  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return fallback;
  }

  return parsed;
}

function parseToolkits(value: string | undefined): string[] {
  if (!value) {
    return [];
  }

  return value
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

function parseTenants(value: string | undefined): TenantScope[] {
  if (!value) {
    return DEFAULT_TENANTS;
  }

  const parsed = value
    .split(',')
    .map((segment) => segment.trim())
    .filter((segment) => segment.length > 0)
    .map((segment) => {
      const [tenantIdRaw, workspaceIdRaw] = segment.split(':');
      const tenantId = (tenantIdRaw ?? '').trim();
      const workspaceId = (workspaceIdRaw ?? '').trim();
      if (!tenantId || !workspaceId) {
        return undefined;
      }

      return { tenantId, workspaceId };
    })
    .filter((scope): scope is TenantScope => scope !== undefined);

  return parsed.length > 0 ? parsed : DEFAULT_TENANTS;
}

function getConfig(): SupervisorConfig {
  const intervalSeconds = parsePositiveInt(process.env.AUTONOMY_CYCLE_INTERVAL_SECONDS, 900);
  const maxCycles = parsePositiveInt(process.env.AUTONOMY_MAX_CYCLES, Number.MAX_SAFE_INTEGER);
  const promptUpgradeEveryCycles = parsePositiveInt(process.env.AUTONOMY_PROMPT_UPGRADE_EVERY_CYCLES, 7);

  return {
    tenants: parseTenants(process.env.AUTONOMY_TENANTS),
    connectedToolkits: parseToolkits(process.env.AUTONOMY_CONNECTED_TOOLKITS),
    disableExternalActions: parseBool(process.env.AUTONOMY_DISABLE_EXTERNAL_ACTIONS, false),
    cycleIntervalMs: intervalSeconds * 1000,
    maxCycles,
    promptUpgradeEveryCycles,
    failFast: parseBool(process.env.AUTONOMY_FAIL_FAST, false)
  };
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

async function runPromptUpgradesForScope(scope: TenantScope): Promise<void> {
  const targets = [
    {
      agentId: 'prompt-intelligence',
      promptKey: 'executive_summary',
      caseData: {
        caseId: `auto-${scope.tenantId}-exec-summary`,
        objective: 'Summarize weekly enterprise KPI movement with strict grounding.',
        systemPrompt: 'You are an enterprise executive reporting copilot.',
        userPrompt: 'Create the weekly KPI and risk summary for leadership.',
        contextDocs: ['KPI dashboard', 'Audit event digest', 'Budget utilization report']
      }
    },
    {
      agentId: 'fullstack-dev',
      promptKey: 'incident_response',
      caseData: {
        caseId: `auto-${scope.tenantId}-dev-incident`,
        objective: 'Prepare a low-hallucination incident mitigation response.',
        systemPrompt: 'You are a production reliability engineering copilot.',
        userPrompt: 'Draft the remediation runbook for high-severity incident patterns.',
        contextDocs: ['Incident postmortem template', 'SLO report', 'Deployment change log']
      }
    }
  ];

  for (const target of targets) {
    await runWeeklyPromptAutoUpgrade({
      tenantId: scope.tenantId,
      workspaceId: scope.workspaceId,
      agentId: target.agentId,
      promptKey: target.promptKey,
      caseData: target.caseData,
      appliedBy: 'autonomy-supervisor'
    });
  }
}

async function runCycleForScope(
  scope: TenantScope,
  connectedToolkits: string[],
  disableExternalActions: boolean
): Promise<void> {
  const cycle = await runEnterpriseAutonomyCycle({
    tenantId: scope.tenantId,
    workspaceId: scope.workspaceId,
    connectedToolkits,
    disableExternalActions
  });

  const compliance = await fallbackComplianceSloMonitoring({
    tenantId: scope.tenantId,
    workspaceId: scope.workspaceId
  });

  const queue = await jobQueueMonitoring({
    tenantId: scope.tenantId,
    workspaceId: scope.workspaceId
  });

  console.log(
    JSON.stringify(
      {
        status: 'ok',
        phase: 'autonomy-supervisor-cycle',
        tenantId: scope.tenantId,
        workspaceId: scope.workspaceId,
        totals: cycle.totals,
        portfolioScore: cycle.portfolioScore,
        recommendations: cycle.recommendations.length,
        fallbackCompliance: compliance.status,
        queue: {
          queueName: queue.queueName,
          waiting: queue.waiting,
          active: queue.active,
          failed: queue.failed,
          delayed: queue.delayed,
          completed: queue.completed,
          fallbackWriteRate: queue.fallbackWriteRate,
          fallbackWriteThreshold: queue.fallbackWriteThreshold,
          fallbackWriteStatus: queue.fallbackWriteStatus
        }
      },
      null,
      2
    )
  );
}

async function run(): Promise<void> {
  const config = getConfig();
  let shouldStop = false;
  let cycleNumber = 0;

  process.on('SIGINT', () => {
    shouldStop = true;
  });

  process.on('SIGTERM', () => {
    shouldStop = true;
  });

  console.log(
    JSON.stringify(
      {
        status: 'starting',
        phase: 'autonomy-supervisor',
        config: {
          tenants: config.tenants,
          connectedToolkits: config.connectedToolkits,
          disableExternalActions: config.disableExternalActions,
          cycleIntervalMs: config.cycleIntervalMs,
          maxCycles: config.maxCycles,
          promptUpgradeEveryCycles: config.promptUpgradeEveryCycles,
          failFast: config.failFast
        }
      },
      null,
      2
    )
  );

  while (!shouldStop && cycleNumber < config.maxCycles) {
    cycleNumber += 1;
    const startedAt = Date.now();

    for (const scope of config.tenants) {
      try {
        await runCycleForScope(scope, config.connectedToolkits, config.disableExternalActions);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        console.error(
          JSON.stringify(
            {
              status: 'cycle_failed',
              phase: 'autonomy-supervisor-cycle',
              cycleNumber,
              tenantId: scope.tenantId,
              workspaceId: scope.workspaceId,
              error: message
            },
            null,
            2
          )
        );
        if (config.failFast) {
          throw error;
        }
      }
    }

    if (cycleNumber % config.promptUpgradeEveryCycles === 0) {
      for (const scope of config.tenants) {
        try {
          await runPromptUpgradesForScope(scope);
          console.log(
            JSON.stringify(
              {
                status: 'ok',
                phase: 'autonomy-supervisor-prompt-upgrade',
                cycleNumber,
                tenantId: scope.tenantId,
                workspaceId: scope.workspaceId
              },
              null,
              2
            )
          );
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          console.error(
            JSON.stringify(
              {
                status: 'prompt_upgrade_failed',
                phase: 'autonomy-supervisor-prompt-upgrade',
                cycleNumber,
                tenantId: scope.tenantId,
                workspaceId: scope.workspaceId,
                error: message
              },
              null,
              2
            )
          );
          if (config.failFast) {
            throw error;
          }
        }
      }
    }

    const elapsedMs = Date.now() - startedAt;
    const waitMs = Math.max(0, config.cycleIntervalMs - elapsedMs);
    if (!shouldStop && cycleNumber < config.maxCycles && waitMs > 0) {
      await delay(waitMs);
    }
  }

  console.log(
    JSON.stringify(
      {
        status: 'stopped',
        phase: 'autonomy-supervisor',
        completedCycles: cycleNumber,
        reason: shouldStop ? 'signal' : 'max_cycles_reached'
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
        phase: 'autonomy-supervisor',
        error: message
      },
      null,
      2
    )
  );
  process.exit(1);
});