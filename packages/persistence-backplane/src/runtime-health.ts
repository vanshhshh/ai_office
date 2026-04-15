import IORedis from 'ioredis';
import { getDatabaseUrlFromEnv, verifyDatabaseConnectivity } from './sql-client';

export type StartupCheckStatus = 'ok' | 'failed' | 'skipped';

export interface StartupHealthCheck {
  name: string;
  status: StartupCheckStatus;
  detail: string;
}

export interface StartupHealthSummary {
  timestamp: string;
  strict: boolean;
  checks: StartupHealthCheck[];
}

const DEV_MODE_FLAGS = [
  'ON_PREM_MODE',
  'AI_OFFICE_SELF_HOSTED',
  'SELF_HOST_LOCAL_REDIS_ONLY',
  'SELF_HOST_DISABLE_COMPOSIO',
  'SELF_HOST_DISABLE_STRIPE',
  'SANDBOX_MODE',
  'PHASE7_SANDBOX'
] as const;

function nowIso(): string {
  return new Date().toISOString();
}

function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`${name} is required for production runtime`);
  }

  return value;
}

function strictRuntime(): boolean {
  return process.env.NODE_ENV === 'production' || process.env.AI_OFFICE_ENFORCE_REAL_MODE === 'true';
}

function ensureDevModeFlagsDisabled(): StartupHealthCheck {
  for (const flag of DEV_MODE_FLAGS) {
    if (process.env[flag] === 'true') {
      throw new Error(`${flag}=true is not allowed in production runtime`);
    }
  }

  return {
    name: 'dev_flags',
    status: 'ok',
    detail: 'Development bypass flags are disabled'
  };
}

async function verifyRedisConnectivity(redisUrl: string): Promise<void> {
  const client = new IORedis(redisUrl, {
    maxRetriesPerRequest: 1,
    lazyConnect: true
  });

  try {
    await client.connect();
    const pong = await client.ping();
    if (pong !== 'PONG') {
      throw new Error(`Unexpected Redis ping response: ${pong}`);
    }
  } finally {
    await client.quit().catch(() => {
      // ignore shutdown errors
    });
  }
}

async function verifyStripeKey(stripeKey: string, checkNetwork: boolean): Promise<StartupHealthCheck> {
  if (!/^sk_(test|live)_/.test(stripeKey)) {
    throw new Error('STRIPE_SECRET_KEY format is invalid');
  }

  if (!checkNetwork) {
    return {
      name: 'stripe_key',
      status: 'ok',
      detail: 'Stripe secret key format validated'
    };
  }

  const response = await fetch('https://api.stripe.com/v1/account', {
    headers: {
      authorization: `Bearer ${stripeKey}`
    }
  });

  if (!response.ok) {
    const message = await response.text().catch(() => 'Unable to read Stripe response body');
    throw new Error(`Stripe key validation failed (${response.status}): ${message}`);
  }

  return {
    name: 'stripe_key',
    status: 'ok',
    detail: 'Stripe API key validated against Stripe account endpoint'
  };
}

async function verifyOpenAiKey(openAiKey: string, checkNetwork: boolean): Promise<StartupHealthCheck> {
  if (!/^sk-/.test(openAiKey)) {
    throw new Error('OPENAI_API_KEY format is invalid');
  }

  if (!checkNetwork) {
    return {
      name: 'openai_key',
      status: 'ok',
      detail: 'OpenAI API key format validated'
    };
  }

  const response = await fetch('https://api.openai.com/v1/models?limit=1', {
    headers: {
      authorization: `Bearer ${openAiKey}`
    }
  });

  if (!response.ok) {
    const message = await response.text().catch(() => 'Unable to read OpenAI response body');
    throw new Error(`OpenAI key validation failed (${response.status}): ${message}`);
  }

  return {
    name: 'openai_key',
    status: 'ok',
    detail: 'OpenAI key validated against models endpoint'
  };
}

export async function validateProductionStartup(options?: {
  checkNetwork?: boolean;
  logger?: (line: string) => void;
}): Promise<StartupHealthSummary> {
  const logger = options?.logger ?? console.log;
  const checks: StartupHealthCheck[] = [];
  const checkNetwork = options?.checkNetwork ?? process.env.NODE_ENV !== 'test';
  const strict = strictRuntime();

  if (!strict) {
    return {
      timestamp: nowIso(),
      strict,
      checks: [
        {
          name: 'strict_mode',
          status: 'skipped',
          detail: 'Strict production startup validation disabled'
        }
      ]
    };
  }

  const databaseUrl = getDatabaseUrlFromEnv();
  const redisUrl = requireEnv('REDIS_URL');
  const stripeSecretKey = requireEnv('STRIPE_SECRET_KEY');
  requireEnv('STRIPE_WEBHOOK_SECRET');
  const openAiKey = requireEnv('OPENAI_API_KEY');
  requireEnv('COMPOSIO_API_KEY');
  requireEnv('GATEWAY_AUTH_SECRET');

  checks.push(ensureDevModeFlagsDisabled());

  await verifyDatabaseConnectivity();
  checks.push({
    name: 'database',
    status: 'ok',
    detail: `Postgres reachable (${databaseUrl.split('@').pop() ?? 'configured'})`
  });

  await verifyRedisConnectivity(redisUrl);
  checks.push({
    name: 'redis',
    status: 'ok',
    detail: 'Redis reachable and responding to ping'
  });

  checks.push(await verifyStripeKey(stripeSecretKey, checkNetwork));
  checks.push(await verifyOpenAiKey(openAiKey, checkNetwork));

  const summary: StartupHealthSummary = {
    timestamp: nowIso(),
    strict,
    checks
  };

  logger(`[startup-health] ${JSON.stringify(summary)}`);
  return summary;
}
