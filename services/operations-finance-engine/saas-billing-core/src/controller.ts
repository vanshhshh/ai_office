import {
  createBillingPortalSession,
  detectUsageAnomalies,
  enforceQuotaWithBudgetGovernor,
  estimateBillPreview,
  getPlanLibrary,
  getSubscription,
  getThrottleState,
  getUsageSummary,
  linkStripeCustomer,
  listWebhookEvents,
  listSubscriptions,
  listUsageEvents,
  reconcileStripeMeterEvents,
  recordUsage,
  resetUsageWindow,
  setConnectionsActive,
  setBillingPersistenceAdapter,
  usageDashboard,
  upsertSubscription
} from './service';
import {
  processStripeWebhook,
  verifyStripeWebhookSignature
} from './stripe-webhooks';

export const saasBillingCoreController = {
  upsertSubscription,
  getSubscription,
  listSubscriptions,
  linkStripeCustomer,
  recordUsage,
  listUsageEvents,
  getUsageSummary,
  estimateBillPreview,
  getThrottleState,
  resetUsageWindow,
  getPlanLibrary,
  usageDashboard,
  setConnectionsActive,
  createBillingPortalSession,
  detectUsageAnomalies,
  reconcileStripeMeterEvents,
  enforceQuotaWithBudgetGovernor,
  listWebhookEvents,
  verifyStripeWebhookSignature,
  processStripeWebhook,
  setBillingPersistenceAdapter
};
