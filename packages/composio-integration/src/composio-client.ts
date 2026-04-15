import { Composio } from '@composio/core';
import type { ComposioSdkClient } from './types';

let singleton: ComposioSdkClient | undefined;

function composioApiKey(): string {
  const key = process.env.COMPOSIO_API_KEY?.trim();
  if (!key) {
    throw new Error(
      'COMPOSIO_API_KEY is not configured. Production runtime requires a real Composio provider.'
    );
  }

  return key;
}

function composioHost(): string | undefined {
  const host = process.env.COMPOSIO_HOST?.trim();
  return host && host.length > 0 ? host : undefined;
}

function composioBaseUrl(): string | undefined {
  const configured = process.env.COMPOSIO_BASE_URL?.trim();
  if (!configured) {
    return undefined;
  }

  // SDK v0.6 expects backend endpoint; map common legacy value.
  if (configured === 'https://api.composio.dev') {
    return 'https://backend.composio.dev';
  }

  return configured;
}

export function getComposioClient(): ComposioSdkClient {
  if (singleton) {
    return singleton;
  }

  const host = composioHost();
  const baseURL = composioBaseUrl();
  const client = new Composio({
    apiKey: composioApiKey(),
    allowTracking: false,
    ...(baseURL ? { baseURL } : {}),
    ...(host ? { host } : {})
  });
  singleton = client as unknown as ComposioSdkClient;
  return singleton;
}

export function setComposioClientForTests(client?: ComposioSdkClient): void {
  singleton = client;
}
