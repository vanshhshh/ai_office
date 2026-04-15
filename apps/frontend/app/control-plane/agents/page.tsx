import type { Metadata } from 'next';
import Link from 'next/link';
import { PageTitle } from '../../../components/layout/page-title';
import { MetricGrid } from '../../../components/layout/metric-grid';
import { SectionCard } from '../../../components/layout/section-card';
import { loadAgentsForGroup } from './loaders';

export const metadata: Metadata = {
  title: 'Agents Directory'
};

const LINKS = [
  { path: '/control-plane/agents/executive', label: 'Executive Layer' },
  { path: '/control-plane/agents/revenue', label: 'Revenue Engine' },
  { path: '/control-plane/agents/marketing', label: 'Marketing Engine' },
  { path: '/control-plane/agents/product', label: 'Product Engine' },
  { path: '/control-plane/agents/ai-core', label: 'AI Core' }
];

export default async function AgentsOverviewPage(): Promise<JSX.Element> {
  const agents = await loadAgentsForGroup();

  return (
    <div className="space-y-4 pb-8">
      <PageTitle
        eyebrow="Agents"
        title="Installed Agents"
        subtitle="Agent descriptions, status, autonomy level, and live usage visibility."
      />

      <MetricGrid
        metrics={[
          { label: 'Total Agents', value: String(agents.length) },
          { label: 'Running', value: String(agents.filter((agent) => agent.state === 'running').length) },
          { label: 'Degraded', value: String(agents.filter((agent) => agent.state === 'degraded').length) },
          { label: 'Blocked', value: String(agents.filter((agent) => agent.state === 'blocked').length) }
        ]}
      />

      <SectionCard title="Route Navigation" description="Open group-specific control panels.">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {LINKS.map((item) => (
            <Link key={item.path} href={item.path} className="rounded-lg border border-[hsl(var(--border))] p-4 transition-colors hover:bg-[hsl(var(--secondary))/0.45]">
              <div className="font-medium">{item.label}</div>
              <p className="mt-1 text-xs text-[hsl(var(--muted-foreground))]">View KPIs, budgets, and execution state.</p>
            </Link>
          ))}
        </div>
      </SectionCard>

      <SectionCard title="Agent Cards" description="Workspace-scoped operational view.">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {agents.map((agent) => (
            <article key={agent.id} className="rounded-[12px] border border-[hsl(var(--border))] bg-white/55 p-4">
              <p className="text-sm font-semibold text-slate-900">{agent.name}</p>
              <p className="mt-1 text-xs text-slate-600">{agent.engine}</p>
              <div className="mt-3 flex flex-wrap gap-2 text-xs">
                <span className="glass-chip">Autonomy {agent.autonomyLevel}</span>
                <span className="glass-chip">{agent.state}</span>
              </div>
              <p className="mt-2 text-xs text-slate-600">
                Usage {agent.budget.spent.toFixed(0)} / {agent.budget.ceiling.toFixed(0)} {agent.budget.currency}
              </p>
            </article>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}
