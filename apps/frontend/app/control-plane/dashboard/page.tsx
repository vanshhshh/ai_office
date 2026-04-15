import type { Metadata } from 'next';
import { PageTitle } from '../../../components/layout/page-title';
import { SectionCard } from '../../../components/layout/section-card';
import { ControlPlaneDashboardClient } from '../../../components/control-plane/control-plane-dashboard-client';

export const metadata: Metadata = {
  title: 'Control Plane Dashboard'
};

export default function ControlPlaneDashboardPage(): JSX.Element {
  return (
    <div className="space-y-4">
      <PageTitle
        eyebrow="AI Command Center"
        title="Autonomous Workspace Dashboard"
        subtitle="Set goals, monitor progress, launch real executions, and review governance signals from one unified control plane."
      />
      <SectionCard title="Live Workspace Command Center" description="All cards are wired to your existing production backend services.">
        <ControlPlaneDashboardClient />
      </SectionCard>
    </div>
  );
}
