export const routes = {
  health: '/health',
  decisions: '/knowledge/decisions',
  outcomes: '/knowledge/outcomes',
  timeline: '/knowledge/objectives/:objectiveId/timeline',
  relations: '/knowledge/relations'
} as const;