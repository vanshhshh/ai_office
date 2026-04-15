import type { Metadata } from 'next';
import { BillingPortalButton } from '../../../components/billing/portal-button';
import { MetricGrid } from '../../../components/layout/metric-grid';
import { PageTitle } from '../../../components/layout/page-title';
import { SectionCard } from '../../../components/layout/section-card';
import { createServerApiClient } from '../../../lib/server-api';
import { getTenantScope } from '../../../lib/tenant-scope';
import type { WorkspaceUsageSnapshot } from '../../../lib/models';

export const metadata: Metadata = {
  title: 'Billing'
};

export default async function BillingPage(): Promise<JSX.Element> {
  const scope = await getTenantScope();
  const api = await createServerApiClient();
  const usage = await api.get<WorkspaceUsageSnapshot>(
    `/v1/billing/usage?tenantId=${encodeURIComponent(scope.tenantId)}&workspaceId=${encodeURIComponent(scope.workspaceId)}`
  );

  return (
    <div className="space-y-4 pb-8">
      <PageTitle eyebrow="Billing" title="Stripe-Style Billing Workspace" subtitle="Plan, usage, and invoices with live workspace metering." />

      <MetricGrid
        metrics={[
          { label: 'Plan', value: usage.planId.toUpperCase() },
          { label: 'Actions Executed', value: String(usage.actionsExecuted) },
          { label: 'Goals Completed', value: String(usage.goalsCompleted) },
          { label: 'Fallback Count', value: String(usage.fallbackCount) },
          { label: 'Connections Active', value: String(usage.connectionsActive) },
          { label: 'Period', value: `${new Date(usage.periodStart).toLocaleDateString()} - ${new Date(usage.periodEnd).toLocaleDateString()}` }
        ]}
      />

      <SectionCard title="Stripe Billing Portal" description="Open customer portal for invoices and payment methods.">
        <BillingPortalButton tenantId={scope.tenantId} workspaceId={scope.workspaceId} />
      </SectionCard>

      <SectionCard title="Billing Rules">
        <ul className="list-disc space-y-1 pl-4 text-sm text-[hsl(var(--muted-foreground))]">
          <li>Usage tracked by <code>tenant_id</code>, <code>workspace_id</code>, and metering dimensions.</li>
          <li>Hard throttling applies when plan limits are exceeded via Budget Governor integration.</li>
          <li>Stripe customer mapping is managed by <code>saas-billing-core</code>.</li>
        </ul>
      </SectionCard>
    </div>
  );
}
