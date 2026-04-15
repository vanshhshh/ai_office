import { getSharedSqlClient } from '../../../../packages/persistence-backplane/src/sql-client';
import { withRlsScope, type SqlClient } from '../../../../packages/persistence-backplane/src/postgres-rls';
import type { TenantScope } from '../../../../packages/persistence-backplane/src/types';

export type ScopedSqlRow = Record<string, unknown>;

export function sqlClient(): SqlClient {
  return getSharedSqlClient();
}

export async function scopedQuery<TRow>(
  scope: TenantScope,
  text: string,
  values?: unknown[]
): Promise<TRow[]> {
  const client = sqlClient();
  return withRlsScope(client, scope, async () => {
    const result = await client.query<TRow>(text, values);
    return result.rows;
  });
}

export async function queryOne<TRow>(
  scope: TenantScope,
  text: string,
  values?: unknown[]
): Promise<TRow | undefined> {
  const rows = await scopedQuery<TRow>(scope, text, values);
  return rows[0];
}

export async function unsafeQuery<TRow>(text: string, values?: unknown[]): Promise<TRow[]> {
  const result = await sqlClient().query<TRow>(text, values);
  return result.rows;
}
