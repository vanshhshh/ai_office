import type { Metadata } from 'next';
import { AgentGroupPanel } from '../../../../components/agents/agent-group-panel';
import { PageTitle } from '../../../../components/layout/page-title';
import { loadAgentsForGroup } from '../loaders';

export const metadata: Metadata = {
  title: 'Marketing Agents'
};

export default async function MarketingAgentsPage(): Promise<JSX.Element> {
  const agents = await loadAgentsForGroup('marketing');

  return (
    <div className="space-y-4 pb-8">
      <PageTitle title="Marketing and Growth Engine" subtitle="Content, paid acquisition, and search optimization performance." />
      <AgentGroupPanel title="Marketing" subtitle="Content, paid acquisition, and search optimization performance." agents={agents} />
    </div>
  );
}