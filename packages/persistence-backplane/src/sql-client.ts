import { Pool, type PoolConfig } from 'pg';
import type { SqlClient } from './postgres-rls';

let sharedPool: Pool | undefined;

function nonEmptyEnv(value: string | undefined, name: string): string {
  const normalized = value?.trim();
  if (!normalized) {
    throw new Error(`${name} is required for production runtime`);
  }

  return normalized;
}

export function getDatabaseUrlFromEnv(): string {
  return nonEmptyEnv(process.env.DATABASE_URL, 'DATABASE_URL');
}

function readSslModeFromEnvOrUrl(databaseUrl: string): string {
  const fromEnv = process.env.POSTGRES_SSLMODE?.trim() || process.env.PGSSLMODE?.trim();
  if (fromEnv) {
    return fromEnv.toLowerCase();
  }

  try {
    const parsed = new URL(databaseUrl);
    const fromUrl = parsed.searchParams.get('sslmode')?.trim();
    return (fromUrl ?? '').toLowerCase();
  } catch {
    return '';
  }
}

function parseBoolean(value: string | undefined): boolean | undefined {
  if (!value) {
    return undefined;
  }

  const normalized = value.trim().toLowerCase();
  if (normalized === 'true' || normalized === '1' || normalized === 'yes') {
    return true;
  }
  if (normalized === 'false' || normalized === '0' || normalized === 'no') {
    return false;
  }

  return undefined;
}

function resolveSslConfig(databaseUrl: string): PoolConfig['ssl'] | undefined {
  const explicitRejectUnauthorized = parseBoolean(process.env.POSTGRES_SSL_REJECT_UNAUTHORIZED);
  if (typeof explicitRejectUnauthorized === 'boolean') {
    return {
      rejectUnauthorized: explicitRejectUnauthorized
    };
  }

  const sslMode = readSslModeFromEnvOrUrl(databaseUrl);
  if (!sslMode || sslMode === 'disable') {
    return undefined;
  }

  if (sslMode === 'no-verify') {
    return {
      rejectUnauthorized: false
    };
  }

  if (
    sslMode === 'require' ||
    sslMode === 'verify-ca' ||
    sslMode === 'verify-full' ||
    sslMode === 'allow' ||
    sslMode === 'prefer'
  ) {
    return {
      rejectUnauthorized: true
    };
  }

  return undefined;
}

export function getSharedPgPool(): Pool {
  if (sharedPool) {
    return sharedPool;
  }

  const databaseUrl = getDatabaseUrlFromEnv();
  const ssl = resolveSslConfig(databaseUrl);
  sharedPool = new Pool({
    connectionString: databaseUrl,
    ...(ssl ? { ssl } : {}),
    max: 12,
    idleTimeoutMillis: 30_000
  });
  return sharedPool;
}

export function getSharedSqlClient(): SqlClient {
  const pool = getSharedPgPool();
  return {
    query<T = unknown>(text: string, values?: unknown[]): Promise<{ rows: T[] }> {
      return pool.query(text, values) as unknown as Promise<{ rows: T[] }>;
    }
  };
}

export async function verifyDatabaseConnectivity(client?: SqlClient): Promise<void> {
  const sqlClient = client ?? getSharedSqlClient();
  await sqlClient.query('select 1 as ok');
}

export async function closeSharedPgPool(): Promise<void> {
  if (!sharedPool) {
    return;
  }

  await sharedPool.end();
  sharedPool = undefined;
}
