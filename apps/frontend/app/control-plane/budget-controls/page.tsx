import type { Metadata } from 'next';
import { BudgetControlCard } from '../../../components/BudgetControl';
import { MetricGrid } from '../../../components/layout/metric-grid';
import { PageTitle } from '../../../components/layout/page-title';
import { SectionCard } from '../../../components/layout/section-card';
import { createServerApiClient } from '../../../lib/server-api';
import { getTenantScope } from '../../../lib/tenant-scope';
import type { AgentSummary } from '../../../lib/models';

export const metadata: Metadata = {
  title: 'Budget Controls'
};

function aggregateWorkspaceBudget(agents: AgentSummary[]): { ceiling: number; spent: number } {
  return {
    ceiling: agents.reduce((sum, agent) => sum + agent.budget.ceiling, 0),
    spent: agents.reduce((sum, agent) => sum + agent.budget.spent, 0)
  };
}

export default async function BudgetControlsPage(): Promise<JSX.Element> {
  const scope = await getTenantScope();
  const api = await createServerApiClient();
  const response = await api.get<{ items: AgentSummary[] }>(
    `/v1/agents?tenantId=${encodeURIComponent(scope.tenantId)}&workspaceId=${encodeURIComponent(scope.workspaceId)}`
  );

  const budget = aggregateWorkspaceBudget(response.items);
  const utilization = budget.ceiling === 0 ? 0 : Number(((budget.spent / budget.ceiling) * 100).toFixed(2));

  return (
    <div className="space-y-4 pb-8">
      <PageTitle eyebrow="Budgets" title="Budget Control" subtitle="Monthly AI spend, per-agent spend, and burn trends." />

      <MetricGrid
        metrics={[
          { label: 'Workspace Ceiling', value: `INR ${budget.ceiling}` },
          { label: 'Workspace Spend', value: `INR ${budget.spent}` },
          { label: 'Utilization', value: `${utilization}%` },
          { label: 'Scoped Agents', value: String(response.items.length) }
        ]}
      />

      <SectionCard title="Workspace Budget Guardrail" description={`${scope.tenantId}/${scope.workspaceId}`}>
        <BudgetControlCard ceiling={budget.ceiling} spent={budget.spent} currency="INR" />
      </SectionCard>
    </div>
  );
}
