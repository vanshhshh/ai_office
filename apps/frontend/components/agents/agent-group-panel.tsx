import { AgentCard } from '../AgentCard';
import { KPIChart } from '../KPIChart';
import { MetricGrid } from '../layout/metric-grid';
import { SectionCard } from '../layout/section-card';
import type { AgentSummary } from '../../lib/models';

export function AgentGroupPanel({
  title,
  subtitle,
  agents
}: {
  title: string;
  subtitle: string;
  agents: AgentSummary[];
}): JSX.Element {
  const runningCount = agents.filter((agent) => agent.state === 'running').length;
  const blockedCount = agents.filter((agent) => agent.state === 'blocked').length;
  const degradedCount = agents.filter((agent) => agent.state === 'degraded').length;
  const avgScore =
    agents.length === 0
      ? 0
      : Math.round(
          agents.reduce((sum, agent) => sum + (agent.kpi.value / agent.kpi.target) * 100, 0) /
            agents.length
        );

  return (
    <div className="space-y-4">
      <MetricGrid
        metrics={[
          { label: 'Agents in Group', value: String(agents.length) },
          { label: 'Running', value: String(runningCount) },
          { label: 'Degraded', value: String(degradedCount) },
          { label: 'Blocked', value: String(blockedCount) },
          { label: 'Average Score', value: `${avgScore}%` }
        ]}
      />

      <SectionCard title={`${title} KPI Distribution`} description={subtitle}>
        <KPIChart
          data={agents.map((agent) => ({
            label: agent.name,
            value: agent.kpi.value,
            target: agent.kpi.target
          }))}
        />
      </SectionCard>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {agents.map((agent) => (
          <AgentCard
            key={agent.id}
            id={agent.id}
            name={agent.name}
            tenantId={agent.tenantId}
            workspaceId={agent.workspaceId}
            group={agent.group}
            state={agent.state}
            autonomyLevel={agent.autonomyLevel}
            kpiValue={agent.kpi.value}
            kpiTarget={agent.kpi.target}
            budgetCeiling={agent.budget.ceiling}
            budgetSpent={agent.budget.spent}
            lastUpdated={agent.lastUpdated}
          />
        ))}
      </section>
    </div>
  );
}