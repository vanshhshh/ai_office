import type { TenantScope } from './types';

export interface SqlQuery {
  text: string;
  values: unknown[];
}

export interface SqlClient {
  query<T = unknown>(text: string, values?: unknown[]): Promise<{ rows: T[] }>;
}

export function buildRlsScopeStatements(scope: TenantScope): SqlQuery[] {
  return [
    {
      text: "select set_config('app.tenant_id', $1, true)",
      values: [scope.tenantId]
    },
    {
      text: "select set_config('app.workspace_id', $1, true)",
      values: [scope.workspaceId]
    }
  ];
}

export async function withRlsScope<T>(
  client: SqlClient,
  scope: TenantScope,
  operation: () => Promise<T>
): Promise<T> {
  const statements = buildRlsScopeStatements(scope);
  for (const statement of statements) {
    await client.query(statement.text, statement.values);
  }

  return operation();
}
