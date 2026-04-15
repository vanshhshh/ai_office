export interface IntegrationMetrics {
  activeConnections: number;
  failedConnections: number;
  customApiKeys: number;
}

export function buildIntegrationMetrics(input: {
  activeConnections: number;
  failedConnections: number;
  customApiKeys: number;
}): IntegrationMetrics {
  return {
    activeConnections: input.activeConnections,
    failedConnections: input.failedConnections,
    customApiKeys: input.customApiKeys
  };
}
