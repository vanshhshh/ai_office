export interface IntegrationToolHealth {
  composioConfigured: boolean;
  hasApiKey: boolean;
}

export function integrationToolHealth(): IntegrationToolHealth {
  const apiKey = process.env.COMPOSIO_API_KEY;
  return {
    composioConfigured: Boolean(apiKey),
    hasApiKey: Boolean(apiKey && apiKey.length >= 10)
  };
}
