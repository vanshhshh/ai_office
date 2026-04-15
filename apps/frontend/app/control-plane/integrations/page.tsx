import type { Metadata } from 'next';
import { IntegrationsClient } from '../../../components/integrations/integrations-client';
import { MetricGrid } from '../../../components/layout/metric-grid';
import { PageTitle } from '../../../components/layout/page-title';
import { SectionCard } from '../../../components/layout/section-card';
import { GlassPanel } from '../../../components/ui/glass';
import { createServerApiClient } from '../../../lib/server-api';
import { getTenantScope } from '../../../lib/tenant-scope';
import type { IntegrationConnection, IntegrationToolkit } from '../../../lib/models';
import {
  AppWindow,
  Disc3,
  Github,
  Inbox,
  Landmark,
  MessageSquareMore,
  NotepadText,
  Orbit,
  PanelsTopLeft,
  Send,
  Zap
} from 'lucide-react';

export const metadata: Metadata = {
  title: 'Integrations'
};

export default async function IntegrationsControlPlanePage(): Promise<JSX.Element> {
  const scope = await getTenantScope();
  const api = await createServerApiClient();
  const [toolkitsResult, connectionsResult] = await Promise.allSettled([
    api.get<{ items: IntegrationToolkit[] }>('/v1/integrations/available-toolkits'),
    api.get<{ items: IntegrationConnection[] }>(
      `/v1/integrations/my-connections?tenantId=${encodeURIComponent(scope.tenantId)}&workspaceId=${encodeURIComponent(scope.workspaceId)}`
    )
  ]);

  const toolkits =
    toolkitsResult.status === 'fulfilled' ? toolkitsResult.value.items : [];
  const connections =
    connectionsResult.status === 'fulfilled' ? connectionsResult.value.items : [];
  const warnings = [
    toolkitsResult.status === 'rejected' ? toolkitsResult.reason : undefined,
    connectionsResult.status === 'rejected' ? connectionsResult.reason : undefined
  ]
    .map((value) => (value instanceof Error ? value.message : undefined))
    .filter((value): value is string => Boolean(value));

  return (
    <div className="space-y-4 pb-8">
      <PageTitle
        eyebrow="Connectors"
        title="Connector Workspace"
        subtitle="Manage Composio-powered integrations for real execution across your business tools."
      />

      <MetricGrid
        metrics={[
          { label: 'Popular Toolkits', value: String(toolkits.length) },
          { label: 'Connected', value: String(connections.filter((item) => item.status === 'ACTIVE').length) },
          { label: 'Pending OAuth', value: String(connections.filter((item) => item.status === 'INITIATED').length) },
          { label: 'Tenant Scope', value: `${scope.tenantId}/${scope.workspaceId}` }
        ]}
      />

      {warnings.length > 0 ? (
        <GlassPanel className="border-amber-200/80 bg-amber-50/80 p-4 text-sm text-amber-900">
          <p className="font-semibold">Some integration data is temporarily unavailable.</p>
          <p className="mt-1">{warnings[0]}</p>
        </GlassPanel>
      ) : null}

      <GlassPanel className="p-5">
        <p className="text-sm font-semibold text-slate-900">Popular connectors</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
          {[
            { label: 'Google', icon: Orbit },
            { label: 'Gmail', icon: Inbox },
            { label: 'Slack', icon: MessageSquareMore },
            { label: 'Discord', icon: Disc3 },
            { label: 'Stripe', icon: Landmark },
            { label: 'Notion', icon: NotepadText },
            { label: 'Hubspot', icon: PanelsTopLeft },
            { label: 'Salesforce', icon: AppWindow },
            { label: 'GitHub', icon: Github },
            { label: 'Zapier', icon: Zap },
            { label: 'Airtable', icon: Send }
          ].map((connector) => {
            const Icon = connector.icon;
            return (
              <div key={connector.label} className="flex items-center gap-2 rounded-[12px] border border-[hsl(var(--border))] bg-white/55 px-3 py-2 text-sm text-slate-700">
                <Icon className="size-4 text-[hsl(var(--primary))]" />
                {connector.label}
              </div>
            );
          })}
        </div>
      </GlassPanel>

      <SectionCard title="Connector Management" description="Connect, reconnect, disconnect, and manage custom API keys.">
        <IntegrationsClient tenantId={scope.tenantId} workspaceId={scope.workspaceId} />
      </SectionCard>
    </div>
  );
}
