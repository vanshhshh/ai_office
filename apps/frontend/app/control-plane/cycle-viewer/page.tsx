import type { Metadata } from 'next';
import { CycleViewerClient } from '../../../components/cycle/cycle-viewer-client';
import { MetricGrid } from '../../../components/layout/metric-grid';
import { PageTitle } from '../../../components/layout/page-title';
import { SectionCard } from '../../../components/layout/section-card';
import { getTenantScope } from '../../../lib/tenant-scope';

export const metadata: Metadata = {
  title: 'Cycle Viewer'
};

export default async function CycleViewerPage(): Promise<JSX.Element> {
  const scope = await getTenantScope();

  return (
    <div className="space-y-4 pb-8">
      <PageTitle title="Realtime Cycle Viewer" subtitle="Live cycle feed with progress updates, agent logs, and fallback alerts." />

      <MetricGrid
        metrics={[
          { label: 'Realtime Channel', value: process.env.NEXT_PUBLIC_WS_URL ?? 'ws://localhost:3030/frontend-events' },
          { label: 'Progress Topic', value: 'cycle.<sessionId>' },
          { label: 'Event Types', value: 'progress | agent_log | fallback_alert | completed' },
          { label: 'Tenant Scope', value: `${scope.tenantId}/${scope.workspaceId}` }
        ]}
      />

      <SectionCard title="Session Viewer" description="Subscribe to cycle stream topics.">
        <CycleViewerClient />
      </SectionCard>
    </div>
  );
}