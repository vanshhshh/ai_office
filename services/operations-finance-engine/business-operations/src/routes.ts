export const routes = {
  health: '/health',
  sopTemplates: '/ops/sop-templates',
  runWorkflow: '/ops/workflows',
  workflowHealth: '/ops/workflows/:runId/health',
  autonomousRun: '/ops/workflows/autonomous-run'
} as const;
