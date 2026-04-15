export type AnalyticsToolkit = 'vercel' | 'netlify';

export interface AnalyticsActionPlan {
  actionType: 'fetch_performance_analytics';
  toolkitSlug: AnalyticsToolkit;
  toolSlug: string;
  estimatedCost: number;
  payload: Record<string, unknown>;
}

export function createAnalyticsAction(input: {
  toolkit: AnalyticsToolkit;
  siteId: string;
}): AnalyticsActionPlan {
  return {
    actionType: 'fetch_performance_analytics',
    toolkitSlug: input.toolkit,
    toolSlug:
      input.toolkit === 'vercel'
        ? 'VERCEL_GET_ANALYTICS'
        : 'NETLIFY_GET_ANALYTICS',
    estimatedCost: 26,
    payload: {
      siteId: input.siteId
    }
  };
}
