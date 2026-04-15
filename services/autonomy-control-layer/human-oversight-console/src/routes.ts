export const routes = {
  health: '/health',
  oversightState: '/oversight/state',
  emergencyStop: '/oversight/emergency-stop',
  blockEngine: '/oversight/blocked-engines/:engineId',
  evaluate: '/oversight/evaluate'
} as const;