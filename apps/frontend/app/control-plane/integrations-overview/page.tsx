import type { Metadata } from 'next';
import { MetricGrid } from '../../../components/layout/metric-grid';
import { PageTitle } from '../../../components/layout/page-title';
import { SectionCard } from '../../../components/layout/section-card';
import { Badge } from '../../../components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '../../../components/ui/table';
import { IntegrationOverviewActions } from '../../../components/integrations/overview-actions';
import { createServerApiClient } from '../../../lib/server-api';
import { getTenantScope } from '../../../lib/tenant-scope';
import type { IntegrationOverviewItem } from '../../../lib/models';

export const metadata: Metadata = {
  title: 'Connected Apps Overview'
};

function healthVariant(health: IntegrationOverviewItem['health']): 'success' | 'warning' | 'danger' | 'secondary' {
  if (health === 'healthy') {
    return 'success';
  }
  if (health === 'degraded') {
    return 'warning';
  }
  if (health === 'critical') {
    return 'danger';
  }

  return 'secondary';
}

export default async function IntegrationsOverviewPage(): Promise<JSX.Element> {
  const scope = await getTenantScope();
  const api = await createServerApiClient();
  const payloadResult = await Promise.allSettled([
    api.get<{ items: IntegrationOverviewItem[] }>(
      `/v1/integrations/overview?tenantId=${encodeURIComponent(scope.tenantId)}&workspaceId=${encodeURIComponent(scope.workspaceId)}`
    )
  ]);
  const payload = payloadResult[0];
  const overview = payload.status === 'fulfilled' ? payload.value.items : [];
  const warning =
    payload.status === 'rejected'
      ? payload.reason instanceof Error
        ? payload.reason.message
        : 'Integration overview is unavailable'
      : undefined;

  return (
    <div className="space-y-4 pb-8">
      <PageTitle title="Connected Apps Overview" subtitle="Health badges, last action context, reconnect, and disconnect controls." />

      <MetricGrid
        metrics={[
          { label: 'Healthy Apps', value: String(overview.filter((item) => item.health === 'healthy').length) },
          { label: 'Degraded Apps', value: String(overview.filter((item) => item.health === 'degraded').length) },
          { label: 'Critical Apps', value: String(overview.filter((item) => item.health === 'critical').length) },
          { label: 'Disconnected Apps', value: String(overview.filter((item) => item.health === 'disconnected').length) }
        ]}
      />

      {warning ? (
        <SectionCard title="Overview Notice" description={warning}>
          <p className="text-sm text-[hsl(var(--muted-foreground))]">
            Data will appear here once the integrations service responds.
          </p>
        </SectionCard>
      ) : null}

      <SectionCard title="Connected Apps Table">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>App</TableHead>
              <TableHead>Slug</TableHead>
              <TableHead>Health</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Last Action</TableHead>
              <TableHead>Summary</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {overview.slice(0, 20).map((item) => (
              <TableRow key={`${item.toolkitSlug}-${item.connectionId ?? 'none'}`}>
                <TableCell>{item.toolkitName}</TableCell>
                <TableCell><code>{item.toolkitSlug}</code></TableCell>
                <TableCell><Badge variant={healthVariant(item.health)}>{item.health}</Badge></TableCell>
                <TableCell>{item.connectionStatus}</TableCell>
                <TableCell>{item.lastActionAt ? new Date(item.lastActionAt).toLocaleString() : 'n/a'}</TableCell>
                <TableCell>{item.lastActionSummary}</TableCell>
                <TableCell>
                  <IntegrationOverviewActions
                    tenantId={scope.tenantId}
                    workspaceId={scope.workspaceId}
                    toolkitSlug={item.toolkitSlug}
                    connectionId={item.connectionId}
                    canReconnect={item.canReconnect}
                    canDisconnect={item.canDisconnect}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </SectionCard>
    </div>
  );
}
