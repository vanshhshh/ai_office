import type { Metadata } from 'next';
import { loadFrontendSettings } from '../../lib/settings';
import { getTenantScope } from '../../lib/tenant-scope';
import { MetricGrid } from '../../components/layout/metric-grid';
import { PageTitle } from '../../components/layout/page-title';
import { SectionCard } from '../../components/layout/section-card';
import { CriticalityOverrideForm } from '../../components/settings/criticality-override-form';

export const metadata: Metadata = {
  title: 'Settings'
};

export default async function SettingsPage(): Promise<JSX.Element> {
  const settings = loadFrontendSettings();
  const scope = await getTenantScope();

  return (
    <div className="control-shell space-y-4 py-4">
      <PageTitle title="Frontend Settings" subtitle="Runtime settings, local controls, and tenant criticality overrides." />

      <MetricGrid
        metrics={[
          { label: 'API Base URL', value: settings.apiBaseUrl },
          { label: 'Refresh Interval', value: `${settings.refreshIntervalMs}ms` },
          { label: 'Realtime', value: settings.realtimeEnabled ? 'ENABLED' : 'DISABLED' },
          { label: 'Preferred Currency', value: settings.preferredCurrency }
        ]}
      />

      <SectionCard title="Tenant Criticality Overrides" description={`${scope.tenantId}/${scope.workspaceId}`}>
        <CriticalityOverrideForm tenantId={scope.tenantId} workspaceId={scope.workspaceId} />
      </SectionCard>

      <SectionCard title="Environment Controls">
        <ul className="space-y-2 text-sm text-[hsl(var(--muted-foreground))]">
          <li><code>NEXT_PUBLIC_API_BASE_URL</code>: API gateway base URL.</li>
          <li><code>NEXT_PUBLIC_WS_URL</code> / <code>NEXT_PUBLIC_SSE_URL</code>: realtime transport endpoints.</li>
          <li><code>GATEWAY_AUTH_SECRET</code>: required for signed gateway JWT enforcement.</li>
        </ul>
      </SectionCard>
    </div>
  );
}
