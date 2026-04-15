import type { Metadata } from 'next';
import { AgentGroupPanel } from '../../../../components/agents/agent-group-panel';
import { PageTitle } from '../../../../components/layout/page-title';
import { loadAgentsForGroup } from '../loaders';

export const metadata: Metadata = {
  title: 'AI Core Agents'
};

export default async function AiCoreAgentsPage(): Promise<JSX.Element> {
  const agents = await loadAgentsForGroup('ai-core');

  return (
    <div className="space-y-4 pb-8">
      <PageTitle title="AI Engineering Core" subtitle="Model, prompt, and orchestration intelligence control surface." />
      <AgentGroupPanel title="AI Core" subtitle="Model, prompt, and orchestration intelligence control surface." agents={agents} />
    </div>
  );
}