import type { Metadata } from 'next';
import { AgentGroupPanel } from '../../../../components/agents/agent-group-panel';
import { PageTitle } from '../../../../components/layout/page-title';
import { loadAgentsForGroup } from '../loaders';

export const metadata: Metadata = {
  title: 'Product Agents'
};

export default async function ProductAgentsPage(): Promise<JSX.Element> {
  const agents = await loadAgentsForGroup('product');

  return (
    <div className="space-y-4 pb-8">
      <PageTitle title="Product and Development Engine" subtitle="Delivery throughput, reliability, and release safety controls." />
      <AgentGroupPanel title="Product" subtitle="Delivery throughput, reliability, and release safety controls." agents={agents} />
    </div>
  );
}