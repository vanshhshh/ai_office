import type { Metadata } from 'next';
import { KPIChart } from '../../../components/KPIChart';
import { MetricGrid } from '../../../components/layout/metric-grid';
import { PageTitle } from '../../../components/layout/page-title';
import { SectionCard } from '../../../components/layout/section-card';
import { createServerApiClient } from '../../../lib/server-api';
import { getTenantScope } from '../../../lib/tenant-scope';
import type { DashboardSummary } from '../../../lib/models';

export const metadata: Metadata = {
  title: 'Analytics'
};

export default async function AnalyticsPage(): Promise<JSX.Element> {
  const scope = await getTenantScope();
  const api = await createServerApiClient();
  const summary = await api.get<DashboardSummary>(
    `/v1/dashboard?tenantId=${encodeURIComponent(scope.tenantId)}&workspaceId=${encodeURIComponent(scope.workspaceId)}`
  );

  const totalBudget = summary.agents.reduce((sum, agent) => sum + agent.budget.ceiling, 0);
  const totalSpend = summary.agents.reduce((sum, agent) => sum + agent.budget.spent, 0);
  const utilization = totalBudget === 0 ? 0 : Number(((totalSpend / totalBudget) * 100).toFixed(2));

  return (
    <div className="space-y-4 pb-8">
      <PageTitle title="Analytics and Evaluation" subtitle="KPI, budget, and group-level performance insights." generatedAt={summary.generatedAt} />

      <MetricGrid
        metrics={[
          { label: 'Portfolio Score', value: `${summary.portfolioScore}%` },
          { label: 'Total Budget', value: `INR ${totalBudget}` },
          { label: 'Total Spend', value: `INR ${totalSpend}` },
          { label: 'Budget Utilization', value: `${utilization}%` }
        ]}
      />

      <SectionCard title="Group Performance">
        <KPIChart
          data={Object.entries(summary.groupScores).map(([group, score]) => ({
            label: group,
            value: score,
            target: 100
          }))}
        />
      </SectionCard>

      <SectionCard title="Agent KPI Top 12">
        <KPIChart
          data={summary.agents.slice(0, 12).map((agent) => ({
            label: agent.name,
            value: agent.kpi.value,
            target: agent.kpi.target
          }))}
        />
      </SectionCard>
    </div>
  );
}