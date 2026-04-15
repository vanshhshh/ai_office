import type { Metadata } from 'next';
import { KPIChart } from '../../../components/KPIChart';
import { MetricGrid } from '../../../components/layout/metric-grid';
import { PageTitle } from '../../../components/layout/page-title';
import { SectionCard } from '../../../components/layout/section-card';
import { createServerApiClient } from '../../../lib/server-api';
import { getTenantScope } from '../../../lib/tenant-scope';
import type { DashboardSummary } from '../../../lib/models';

export const metadata: Metadata = {
  title: 'Goals & KPIs'
};

export default async function GoalsKpisPage(): Promise<JSX.Element> {
  const scope = await getTenantScope();
  const api = await createServerApiClient();
  const summary = await api.get<DashboardSummary>(
    `/v1/dashboard?tenantId=${encodeURIComponent(scope.tenantId)}&workspaceId=${encodeURIComponent(scope.workspaceId)}`
  );

  const goalMet = summary.agents.filter((agent) => agent.kpi.value >= agent.kpi.target).length;
  const atRisk = summary.agents.filter((agent) => agent.state === 'degraded' || agent.state === 'blocked').length;

  return (
    <div className="space-y-4 pb-8">
      <PageTitle eyebrow="Goals" title="Goal Tracker" subtitle="Track progress, status, associated agents, and KPI momentum." generatedAt={summary.generatedAt} />

      <MetricGrid
        metrics={[
          { label: 'Goals Met', value: String(goalMet) },
          { label: 'Goals At Risk', value: String(atRisk) },
          { label: 'Portfolio Score', value: `${summary.portfolioScore}%` },
          { label: 'Agent Count', value: String(summary.agents.length) }
        ]}
      />

      <SectionCard title="Goal Progress by Agent">
        <div className="space-y-3">
          {summary.agents.slice(0, 12).map((agent) => {
            const pct = agent.kpi.target <= 0 ? 0 : Math.min(100, (agent.kpi.value / agent.kpi.target) * 100);
            return (
              <div key={agent.id} className="rounded-[12px] border border-[hsl(var(--border))] bg-white/55 p-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{agent.name}</p>
                    <p className="text-xs text-slate-600">{agent.group}</p>
                  </div>
                  <p className="text-xs font-semibold text-slate-700">{pct.toFixed(0)}%</p>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-[hsl(var(--secondary))]">
                  <div className="h-full rounded-full bg-[hsl(var(--primary))]" style={{ width: `${pct}%` }} />
                </div>
                <p className="mt-1 text-xs text-slate-600">Metric {agent.kpi.value} / {agent.kpi.target}</p>
              </div>
            );
          })}
        </div>
      </SectionCard>

      <SectionCard title="KPI Distribution">
        <KPIChart
          data={summary.agents.slice(0, 15).map((agent) => ({
            label: agent.name,
            value: agent.kpi.value,
            target: agent.kpi.target
          }))}
        />
      </SectionCard>
    </div>
  );
}
