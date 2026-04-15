export const routes = {
  health: '/health',
  availableToolkits: '/integrations/available-toolkits',
  initiateConnect: '/integrations/initiate-connect',
  callback: '/integrations/callback',
  myConnections: '/integrations/my-connections',
  overview: '/integrations/overview',
  jobQueueMonitoring: '/integrations/job-queue-monitoring',
  observabilitySlo: '/integrations/observability-slo',
  fallbackComplianceSlo: '/integrations/fallback-slo',
  reconnect: '/integrations/reconnect',
  disconnect: '/integrations/disconnect',
  customApiKeys: '/integrations/custom-api-keys',
  mcpExport: '/integrations/mcp-export'
} as const;
