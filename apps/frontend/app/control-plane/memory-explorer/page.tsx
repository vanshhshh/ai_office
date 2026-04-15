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
  title: 'Memory Explorer'
};

export default async function MemoryExplorerPage(): Promise<JSX.Element> {
  const scope = await getTenantScope();
  const api = await createServerApiClient();
  const response = await api.get<{ items: AgentSummary[] }>(
    `/v1/agents?tenantId=${encodeURIComponent(scope.tenantId)}&workspaceId=${encodeURIComponent(scope.workspaceId)}`
  );

  const vectorNamespace = `${scope.tenantId}.${scope.workspaceId}.vector`;
  const graphNamespace = `${scope.tenantId}.${scope.workspaceId}.graph`;
  const sessionNamespace = `${scope.tenantId}.${scope.workspaceId}.session`;

  return (
    <div className="space-y-4 pb-8">
      <PageTitle title="Memory Explorer" subtitle="Inspect tenant-scoped vector, graph, and session memory boundaries." />

      <MetricGrid
        metrics={[
          { label: 'Isolated Namespaces', value: '3' },
          { label: 'Scoped Agents', value: String(response.items.length) },
          { label: 'Cross-tenant Mixing', value: 'BLOCKED' },
          { label: 'Retrieval Mode', value: 'tenant/workspace scoped' }
        ]}
      />

      <SectionCard title="Namespace Registry">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Tenant</TableHead>
              <TableHead>Workspace</TableHead>
              <TableHead>Agents</TableHead>
              <TableHead>Vector Namespace</TableHead>
              <TableHead>Graph Scope</TableHead>
              <TableHead>Session Scope</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell>{scope.tenantId}</TableCell>
              <TableCell>{scope.workspaceId}</TableCell>
              <TableCell>{response.items.length}</TableCell>
              <TableCell>{vectorNamespace}</TableCell>
              <TableCell>{graphNamespace}</TableCell>
              <TableCell>{sessionNamespace}</TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </SectionCard>
    </div>
  );
}