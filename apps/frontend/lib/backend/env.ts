export interface BackendRuntimeEnv {
  gatewayAuthSecret: string;
  databaseUrl: string;
  redisUrl: string;
  stripeSecretKey: string;
  composioApiKey: string;
  openAiApiKey: string;
}

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`${name} is required for API runtime`);
  }

  return value;
}

let cached: BackendRuntimeEnv | undefined;

export function getBackendEnv(): BackendRuntimeEnv {
  if (cached) {
    return cached;
  }

  cached = {
    gatewayAuthSecret: required('GATEWAY_AUTH_SECRET'),
    databaseUrl: required('DATABASE_URL'),
    redisUrl: required('REDIS_URL'),
    stripeSecretKey: required('STRIPE_SECRET_KEY'),
    composioApiKey: required('COMPOSIO_API_KEY'),
    openAiApiKey: required('OPENAI_API_KEY')
  };

  process.env.AI_OFFICE_ENFORCE_REAL_MODE = 'true';

  return cached;
}
