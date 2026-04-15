import {
  listPromptVariantUpgrades
} from '../../packages/agent-framework/src';
import { runWeeklyPromptAutoUpgrade } from '../../services/ai-engineering-core/prompt-intelligence/src/service';

async function run(): Promise<void> {
  const tenantId = process.env.PROMPT_UPGRADE_TENANT_ID ?? 'tenant-staging';
  const workspaceId = process.env.PROMPT_UPGRADE_WORKSPACE_ID ?? 'workspace-staging';
  const appliedBy = process.env.PROMPT_UPGRADE_APPLIED_BY ?? 'weekly-cron';

  const targets = [
    {
      agentId: 'prompt-intelligence',
      promptKey: 'executive_summary',
      caseData: {
        caseId: 'weekly-exec-summary',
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
        caseId: 'weekly-dev-incident',
        objective: 'Prepare a low-hallucination incident mitigation response.',
        systemPrompt: 'You are a production reliability engineering copilot.',
        userPrompt: 'Draft the remediation runbook for high-severity incident patterns.',
        contextDocs: ['Incident postmortem template', 'SLO report', 'Deployment change log']
      }
    },
    {
      agentId: 'reputation-monitoring',
      promptKey: 'market_signal_digest',
      caseData: {
        caseId: 'weekly-market-digest',
        objective: 'Generate a concise market signal digest with explicit confidence levels.',
        systemPrompt: 'You are a market-monitoring analyst.',
        userPrompt: 'Provide the weekly brand and market signal digest.',
        contextDocs: ['Sentiment feed', 'Top mentions', 'Competitive benchmark']
      }
    }
  ];

  const results = [];
  for (const target of targets) {
    const result = await runWeeklyPromptAutoUpgrade({
      tenantId,
      workspaceId,
      agentId: target.agentId,
      promptKey: target.promptKey,
      caseData: target.caseData,
      appliedBy
    });
    results.push({
      agentId: target.agentId,
      promptKey: target.promptKey,
      winner: result.winner,
      appliedVariantId: result.appliedVariantId,
      successRate:
        result.winner === 'B'
          ? result.abResult.variantB.successRate
          : result.abResult.variantA.successRate,
      hallucinationRate:
        result.winner === 'B'
          ? result.abResult.variantB.hallucinationRate
          : result.abResult.variantA.hallucinationRate
    });
  }

  const active = listPromptVariantUpgrades({
    tenantId,
    workspaceId
  });

  console.log(
    JSON.stringify(
      {
        status: 'ok',
        phase: 'weekly-prompt-auto-upgrade',
        tenantId,
        workspaceId,
        appliedBy,
        appliedCount: results.length,
        results,
        activeVariantCount: active.length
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
        phase: 'weekly-prompt-auto-upgrade',
        error: message
      },
      null,
      2
    )
  );
  process.exit(1);
});
