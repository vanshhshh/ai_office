import { createHmac, timingSafeEqual } from 'node:crypto';
import {
  applySubscriptionStatusByStripeCustomer,
  findScopeByStripeCustomer,
  getSubscription,
  normalizeBillingPlan,
  recordWebhookEvent,
  upsertSubscription,
  type SubscriptionStatus
} from './service';

interface StripeEventObject {
  customer?: string;
  status?: string;
  metadata?: Record<string, string>;
}

interface StripeWebhookEvent {
  id: string;
  type: string;
  created?: number;
  data: {
    object: StripeEventObject;
  };
}

export interface StripeWebhookResult {
  accepted: boolean;
  duplicate: boolean;
  eventId?: string;
  eventType?: string;
  reason: string;
}

const processedEventIds = new Set<string>();

function mapSubscriptionStatus(input?: string): SubscriptionStatus {
  switch (input) {
    case 'active':
      return 'active';
    case 'trialing':
      return 'trialing';
    case 'past_due':
    case 'unpaid':
      return 'past_due';
    case 'canceled':
    case 'incomplete_expired':
      return 'canceled';
    default:
      return 'active';
  }
}

function parseSignatureHeader(header: string): { timestamp: string; signature: string } {
  const parts = header.split(',').map((part) => part.trim());
  const timestamp = parts.find((part) => part.startsWith('t='))?.slice(2);
  const signature = parts.find((part) => part.startsWith('v1='))?.slice(3);
  if (!timestamp || !signature) {
    throw new Error('Invalid Stripe signature header format');
  }

  return { timestamp, signature };
}

export function computeStripeWebhookSignature(payload: string, timestamp: string, secret: string): string {
  return createHmac('sha256', secret)
    .update(`${timestamp}.${payload}`)
    .digest('hex');
}

export function verifyStripeWebhookSignature(input: {
  payload: string;
  signatureHeader: string;
  signingSecret: string;
  toleranceSec?: number;
  nowSec?: number;
}): { valid: boolean; reason?: string } {
  try {
    const { timestamp, signature } = parseSignatureHeader(input.signatureHeader);
    const expected = computeStripeWebhookSignature(
      input.payload,
      timestamp,
      input.signingSecret
    );

    const expectedBuffer = Buffer.from(expected);
    const actualBuffer = Buffer.from(signature);
    if (
      expectedBuffer.length !== actualBuffer.length ||
      !timingSafeEqual(expectedBuffer, actualBuffer)
    ) {
      return { valid: false, reason: 'Invalid Stripe signature' };
    }

    const toleranceSec = input.toleranceSec ?? 300;
    const nowSec = input.nowSec ?? Math.floor(Date.now() / 1000);
    const eventTimestamp = Number(timestamp);
    if (!Number.isFinite(eventTimestamp)) {
      return { valid: false, reason: 'Invalid Stripe signature timestamp' };
    }

    if (Math.abs(nowSec - eventTimestamp) > toleranceSec) {
      return { valid: false, reason: 'Stripe signature timestamp outside tolerance window' };
    }

    return { valid: true };
  } catch (error) {
    return {
      valid: false,
      reason: error instanceof Error ? error.message : 'Stripe signature verification failed'
    };
  }
}

function maybeUpdatePlanFromMetadata(customerId: string, metadata?: Record<string, string>): void {
  const requestedPlan = normalizeBillingPlan(metadata?.plan);
  if (!requestedPlan) {
    return;
  }

  const scope = findScopeByStripeCustomer(customerId);
  if (!scope) {
    return;
  }

  const existing = getSubscription(scope);
  if (!existing) {
    return;
  }

  upsertSubscription({
    tenantId: existing.tenantId,
    workspaceId: existing.workspaceId,
    plan: requestedPlan,
    status: existing.status,
    stripeCustomerId: existing.stripeCustomerId,
    hardThrottle: existing.hardThrottle,
    limits: existing.limits,
    overageRates: existing.overageRates
  });
}

export function processStripeWebhook(input: {
  payload: string;
  signatureHeader: string;
  signingSecret: string;
}): StripeWebhookResult {
  const signatureCheck = verifyStripeWebhookSignature({
    payload: input.payload,
    signatureHeader: input.signatureHeader,
    signingSecret: input.signingSecret
  });
  if (!signatureCheck.valid) {
    return {
      accepted: false,
      duplicate: false,
      reason: signatureCheck.reason ?? 'Invalid signature'
    };
  }

  const event = JSON.parse(input.payload) as StripeWebhookEvent;
  if (!event.id || !event.type) {
    return {
      accepted: false,
      duplicate: false,
      reason: 'Stripe event missing id or type'
    };
  }

  if (processedEventIds.has(event.id)) {
    return {
      accepted: true,
      duplicate: true,
      eventId: event.id,
      eventType: event.type,
      reason: 'Duplicate event ignored'
    };
  }
  processedEventIds.add(event.id);

  const customerId = event.data?.object?.customer;
  let reason = 'Event type not handled';
  switch (event.type) {
    case 'invoice.paid':
      if (customerId) {
        applySubscriptionStatusByStripeCustomer(customerId, 'active');
      }
      reason = 'Invoice payment applied';
      break;
    case 'invoice.payment_failed':
    case 'payment_failed':
      if (customerId) {
        applySubscriptionStatusByStripeCustomer(customerId, 'past_due');
      }
      reason = 'Payment failure applied';
      break;
    case 'customer.subscription.updated':
    case 'subscription.updated':
      if (customerId) {
        const mapped = mapSubscriptionStatus(event.data?.object?.status);
        applySubscriptionStatusByStripeCustomer(customerId, mapped);
        maybeUpdatePlanFromMetadata(customerId, event.data?.object?.metadata);
      }
      reason = 'Subscription update applied';
      break;
    default:
      reason = `Unhandled event type: ${event.type}`;
      break;
  }

  const scope = customerId ? findScopeByStripeCustomer(customerId) : undefined;
  recordWebhookEvent({
    id: event.id,
    type: event.type,
    tenantId: scope?.tenantId,
    workspaceId: scope?.workspaceId,
    stripeCustomerId: customerId,
    handled: true,
    timestamp: new Date((event.created ?? Math.floor(Date.now() / 1000)) * 1000).toISOString()
  });

  return {
    accepted: true,
    duplicate: false,
    eventId: event.id,
    eventType: event.type,
    reason
  };
}
