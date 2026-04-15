import type { Metadata } from 'next';
import { MetricGrid } from '../../../components/layout/metric-grid';
import { PageTitle } from '../../../components/layout/page-title';
import { SectionCard } from '../../../components/layout/section-card';
import { createServerApiClient } from '../../../lib/server-api';
import { getTenantScope } from '../../../lib/tenant-scope';
import type { AutonomyControlSummary } from '../../../lib/models';

export const metadata: Metadata = {
  title: 'Autonomy Control'
};

export default async function AutonomyControlPage(): Promise<JSX.Element> {
  const scope = await getTenantScope();
  const api = await createServerApiClient();
  const summary = await api.get<AutonomyControlSummary>(
    `/v1/autonomy?tenantId=${encodeURIComponent(scope.tenantId)}&workspaceId=${encodeURIComponent(scope.workspaceId)}`
  );

  return (
    <div className="space-y-4 pb-8">
      <PageTitle title="Autonomy Control Console" subtitle="Goal, budget, and human oversight guardrails." />

      <MetricGrid
        metrics={[
          { label: 'Goal Completion', value: `${summary.goalCompletionPct}%` },
          { label: 'Monthly Burn', value: `${summary.monthlyBurnPct}%` },
          { label: 'Oversight State', value: summary.oversightState.toUpperCase() },
          { label: 'Blocked Agents', value: String(summary.blockedAgents.length) }
        ]}
      />

      <section className="grid gap-4 xl:grid-cols-2">
        <SectionCard title="Blocked Agent List">
          {summary.blockedAgents.length ? (
            <ul className="space-y-2 text-sm">
              {summary.blockedAgents.map((agentId) => (
                <li key={agentId} className="rounded-md border border-[hsl(var(--border))] p-2">{agentId}</li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-[hsl(var(--muted-foreground))]">No blocked agents in current snapshot.</p>
          )}
        </SectionCard>

        <SectionCard title="Budget Alerts">
          {summary.budgetAlerts.length ? (
            <ul className="space-y-2 text-sm">
              {summary.budgetAlerts.map((alert) => (
                <li key={alert} className="rounded-md border border-[hsl(var(--border))] p-2">{alert}</li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-[hsl(var(--muted-foreground))]">No budget alerts beyond thresholds.</p>
          )}
        </SectionCard>
      </section>
    </div>
  );
}