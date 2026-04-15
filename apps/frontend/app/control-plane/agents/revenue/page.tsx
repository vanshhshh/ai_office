import type { Metadata } from 'next';
import { AgentGroupPanel } from '../../../../components/agents/agent-group-panel';
import { PageTitle } from '../../../../components/layout/page-title';
import { loadAgentsForGroup } from '../loaders';

export const metadata: Metadata = {
  title: 'Revenue Agents'
};

export default async function RevenueAgentsPage(): Promise<JSX.Element> {
  const agents = await loadAgentsForGroup('revenue');

  return (
    <div className="space-y-4 pb-8">
      <PageTitle title="Revenue and Sales Engine" subtitle="Lead generation, outreach, and pipeline conversion execution." />
      <AgentGroupPanel title="Revenue" subtitle="Lead generation, outreach, and pipeline conversion execution." agents={agents} />
    </div>
  );
}