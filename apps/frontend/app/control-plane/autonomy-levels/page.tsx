import type { Metadata } from 'next';
import { MetricGrid } from '../../../components/layout/metric-grid';
import { PageTitle } from '../../../components/layout/page-title';
import { SectionCard } from '../../../components/layout/section-card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '../../../components/ui/table';
import { createServerApiClient } from '../../../lib/server-api';
import { getTenantScope } from '../../../lib/tenant-scope';
import type { AgentSummary } from '../../../lib/models';

export const metadata: Metadata = {
  title: 'Autonomy Levels'
};

export default async function AutonomyLevelsPage(): Promise<JSX.Element> {
  const scope = await getTenantScope();
  const api = await createServerApiClient();
  const response = await api.get<{ items: AgentSummary[] }>(
    `/v1/agents?tenantId=${encodeURIComponent(scope.tenantId)}&workspaceId=${encodeURIComponent(scope.workspaceId)}`
  );

  const agents = response.items;
  const levelCounts = {
    1: agents.filter((agent) => agent.autonomyLevel === 1).length,
    2: agents.filter((agent) => agent.autonomyLevel === 2).length,
    3: agents.filter((agent) => agent.autonomyLevel === 3).length,
    4: agents.filter((agent) => agent.autonomyLevel === 4).length
  };

  return (
    <div className="space-y-4 pb-8">
      <PageTitle title="Autonomy Level Controls" subtitle="Bounded decision authority by tenant workspace and engine role." />

      <MetricGrid
        metrics={[
          { label: 'Level 1 Advisory', value: String(levelCounts[1]) },
          { label: 'Level 2 Semi-Autonomous', value: String(levelCounts[2]) },
          { label: 'Level 3 Autonomous', value: String(levelCounts[3]) },
          { label: 'Level 4 Strategic', value: String(levelCounts[4]) }
        ]}
      />

      <SectionCard title="Control Policy Matrix">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Level</TableHead>
              <TableHead>Capability</TableHead>
              <TableHead>Guardrail</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow><TableCell>1</TableCell><TableCell>Recommend only</TableCell><TableCell>Human approval mandatory</TableCell></TableRow>
            <TableRow><TableCell>2</TableCell><TableCell>Execute bounded workflows</TableCell><TableCell>No budget reallocation</TableCell></TableRow>
            <TableRow><TableCell>3</TableCell><TableCell>Autonomous execution</TableCell><TableCell>Budget and policy checks required</TableCell></TableRow>
            <TableRow><TableCell>4</TableCell><TableCell>Strategic adaptation</TableCell><TableCell>Oversight and audit lock respected</TableCell></TableRow>
          </TableBody>
        </Table>
      </SectionCard>

      <SectionCard title="Tenant Sample Assignments">
        <ul className="space-y-1 text-sm">
          {agents.slice(0, 14).map((agent) => (
            <li key={agent.id}>
              {agent.tenantId}/{agent.workspaceId} - {agent.name} (L{agent.autonomyLevel})
            </li>
          ))}
        </ul>
      </SectionCard>
    </div>
  );
}