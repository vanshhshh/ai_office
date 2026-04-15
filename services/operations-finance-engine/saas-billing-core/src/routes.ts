export const routes = {
  health: '/health',
  subscriptions: '/saas/subscriptions',
  usage: '/saas/usage',
  usageSummary: '/saas/usage/summary',
  usageDashboard: '/saas/usage/dashboard',
  billingPreview: '/saas/billing/preview',
  billingPortalSession: '/saas/billing/portal-session',
  throttle: '/saas/throttle',
  quotaEnforcement: '/saas/quota/enforce',
  stripeWebhook: '/saas/webhooks/stripe',
  webhookEvents: '/saas/webhooks/events',
  reconcileMeterEvents: '/saas/webhooks/reconcile-meter-events',
  anomalies: '/saas/usage/anomalies'
} as const;
