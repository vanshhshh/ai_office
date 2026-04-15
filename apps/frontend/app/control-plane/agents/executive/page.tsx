import type { Metadata } from 'next';
import { AgentGroupPanel } from '../../../../components/agents/agent-group-panel';
import { PageTitle } from '../../../../components/layout/page-title';
import { loadAgentsForGroup } from '../loaders';

export const metadata: Metadata = {
  title: 'Executive Agents'
};

export default async function ExecutiveAgentsPage(): Promise<JSX.Element> {
  const agents = await loadAgentsForGroup('executive');

  return (
    <div className="space-y-4 pb-8">
      <PageTitle title="Executive Intelligence Layer" subtitle="Strategic command and high-level orchestration agents." />
      <AgentGroupPanel title="Executive" subtitle="Strategic command and high-level orchestration agents." agents={agents} />
    </div>
  );
}