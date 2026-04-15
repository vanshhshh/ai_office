import type { Metadata } from 'next';
import Link from 'next/link';
import { Button } from '../../../../components/ui/button';
import { MetricGrid } from '../../../../components/layout/metric-grid';
import { PageTitle } from '../../../../components/layout/page-title';
import { SectionCard } from '../../../../components/layout/section-card';

export const metadata: Metadata = {
  title: 'Integration Callback'
};

export default function IntegrationsCallbackPage(): JSX.Element {
  return (
    <div className="space-y-4 pb-8">
      <PageTitle title="Integration Callback" subtitle="OAuth handoff completed and tenant connection state updated." />

      <MetricGrid
        metrics={[
          { label: 'OAuth Status', value: 'Success' },
          { label: 'Persistence', value: 'tenant_integrations' },
          { label: 'Next Step', value: 'Sync Connections' },
          { label: 'Return Path', value: '/control-plane/integrations' }
        ]}
      />

      <SectionCard title="What happened">
        <ol className="list-decimal space-y-2 pl-4 text-sm">
          <li>Composio redirects to <code>/integrations/callback</code> with connection metadata.</li>
          <li>Integrations Core validates tenant/workspace scope from auth claims.</li>
          <li>Connection status is persisted and reflected in integrations dashboards.</li>
        </ol>
        <div className="mt-4">
          <Button asChild>
            <Link href="/control-plane/integrations">Back to Integrations</Link>
          </Button>
        </div>
      </SectionCard>
    </div>
  );
}