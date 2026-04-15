export const routes = {
  health: '/health',
  auditEvents: '/audit/events',
  riskAssessment: '/audit/objectives/:objectiveId/risk',
  immutableArchive: '/audit/immutable/archive',
  immutableVerify: '/audit/immutable/verify'
} as const;
