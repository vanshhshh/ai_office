import type { Metadata } from 'next';
import { MetricGrid } from '../../../components/layout/metric-grid';
import { PageTitle } from '../../../components/layout/page-title';
import { SectionCard } from '../../../components/layout/section-card';
import { createServerApiClient } from '../../../lib/server-api';
import { getTenantScope } from '../../../lib/tenant-scope';
import type { DashboardSummary } from '../../../lib/models';

export const metadata: Metadata = {
  title: 'Logs & Audit'
};

export default async function LogsAuditPage(): Promise<JSX.Element> {
  const scope = await getTenantScope();
  const api = await createServerApiClient();
  const summary = await api.get<DashboardSummary>(
    `/v1/dashboard?tenantId=${encodeURIComponent(scope.tenantId)}&workspaceId=${encodeURIComponent(scope.workspaceId)}`
  );

  const blocked = summary.agents.filter((agent) => agent.state === 'blocked');
  const degraded = summary.agents.filter((agent) => agent.state === 'degraded');

  return (
    <div className="space-y-4 pb-8">
      <PageTitle eyebrow="Audit" title="Audit Timeline" subtitle="Agent actions, policy decisions, and security signals." generatedAt={summary.generatedAt} />

      <MetricGrid
        metrics={[
          { label: 'Total Alerts', value: String(summary.alerts.length) },
          { label: 'Blocked Agents', value: String(blocked.length) },
          { label: 'Degraded Agents', value: String(degraded.length) },
          { label: 'Audit Integrity', value: 'IMMUTABLE' }
        ]}
      />

      <SectionCard title="Active Alerts">
        {summary.alerts.length ? (
          <ul className="space-y-2 text-sm">
            {summary.alerts.map((alert) => (
              <li key={`${alert.agentId ?? 'global'}:${alert.message}`} className="rounded-md border border-[hsl(var(--border))] p-3">
                <strong className="mr-2 uppercase">{alert.severity}</strong>
                {alert.message}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-[hsl(var(--muted-foreground))]">No active alerts.</p>
        )}
      </SectionCard>

      <SectionCard title="Action Timeline">
        <div className="space-y-2">
          {summary.agents.slice(0, 16).map((agent) => (
            <div key={agent.id} className="rounded-[12px] border border-[hsl(var(--border))] bg-white/55 p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-slate-900">{agent.name}</p>
                <span className="glass-chip">{agent.state}</span>
              </div>
              <p className="mt-1 text-xs text-slate-600">
                {agent.tenantId} / {agent.workspaceId} / {new Date(agent.lastUpdated).toLocaleString()}
              </p>
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}
