import assert from 'node:assert/strict';
import {
  estimateBillPreview,
  getSubscription,
  getThrottleState,
  getUsageSummary,
  linkStripeCustomer,
  listUsageEvents,
  listWebhookEvents,
  recordUsage,
  resetUsageWindow,
  upsertSubscription
} from '../src/service';
import {
  computeStripeWebhookSignature,
  processStripeWebhook
} from '../src/stripe-webhooks';

async function testUsageMeteringAndTenantIsolation(): Promise<void> {
  upsertSubscription({
    tenantId: 'tenant-a',
    workspaceId: 'workspace-1',
    plan: 'starter'
  });
  upsertSubscription({
    tenantId: 'tenant-b',
    workspaceId: 'workspace-1',
    plan: 'starter'
  });

  const usageA = recordUsage({
    tenantId: 'tenant-a',
    workspaceId: 'workspace-1',
    metric: 'api_calls',
    quantity: 1_000,
    source: 'gateway'
  });
  assert.equal(usageA.accepted, true);

  const usageB = recordUsage({
    tenantId: 'tenant-b',
    workspaceId: 'workspace-1',
    metric: 'api_calls',
    quantity: 400,
    source: 'gateway'
  });
  assert.equal(usageB.accepted, true);

  const summaryA = getUsageSummary({ tenantId: 'tenant-a', workspaceId: 'workspace-1' });
  const summaryB = getUsageSummary({ tenantId: 'tenant-b', workspaceId: 'workspace-1' });

  assert.equal(summaryA.totals.api_calls, 1_000);
  assert.equal(summaryB.totals.api_calls, 400);
}

async function testHardThrottleEnforcement(): Promise<void> {
  upsertSubscription({
    tenantId: 'tenant-throttle',
    workspaceId: 'workspace-1',
    plan: 'starter',
    limits: {
      llm_tokens: 10
    }
  });

  const first = recordUsage({
    tenantId: 'tenant-throttle',
    workspaceId: 'workspace-1',
    metric: 'llm_tokens',
    quantity: 8,
    source: 'model-inference'
  });
  assert.equal(first.accepted, true);

  const blocked = recordUsage({
    tenantId: 'tenant-throttle',
    workspaceId: 'workspace-1',
    metric: 'llm_tokens',
    quantity: 5,
    source: 'model-inference'
  });
  assert.equal(blocked.accepted, false);
  assert.equal(blocked.throttled, true);
  assert.match(blocked.reason, /Hard throttle/);

  const throttleState = getThrottleState({
    tenantId: 'tenant-throttle',
    workspaceId: 'workspace-1'
  });
  assert.equal(throttleState.throttled, false);
}

async function testOverageBillPreview(): Promise<void> {
  upsertSubscription({
    tenantId: 'tenant-enterprise',
    workspaceId: 'workspace-1',
    plan: 'enterprise',
    hardThrottle: false,
    limits: {
      external_api_calls: 20
    },
    overageRates: {
      external_api_calls: 0.5
    }
  });

  const usage = recordUsage({
    tenantId: 'tenant-enterprise',
    workspaceId: 'workspace-1',
    metric: 'external_api_calls',
    quantity: 40,
    source: 'crm-sync'
  });
  assert.equal(usage.accepted, true);

  const preview = estimateBillPreview({
    tenantId: 'tenant-enterprise',
    workspaceId: 'workspace-1'
  });
  assert.ok(preview);
  assert.equal(preview?.overageBreakdown.external_api_calls, 10);
  assert.equal(preview?.total, (preview?.baseFee ?? 0) + 10);
}

async function testStripeLinkingAndReset(): Promise<void> {
  upsertSubscription({
    tenantId: 'tenant-billing',
    workspaceId: 'workspace-1',
    plan: 'growth'
  });

  const linked = linkStripeCustomer(
    { tenantId: 'tenant-billing', workspaceId: 'workspace-1' },
    'cus_abc123'
  );
  assert.equal(linked?.stripeCustomerId, 'cus_abc123');
  assert.equal(
    getSubscription({ tenantId: 'tenant-billing', workspaceId: 'workspace-1' })?.stripeCustomerId,
    'cus_abc123'
  );

  recordUsage({
    tenantId: 'tenant-billing',
    workspaceId: 'workspace-1',
    metric: 'api_calls',
    quantity: 1_500,
    source: 'api-gateway'
  });

  const beforeReset = listUsageEvents({
    tenantId: 'tenant-billing',
    workspaceId: 'workspace-1'
  });
  assert.ok(beforeReset.length >= 1);

  const removed = resetUsageWindow({
    tenantId: 'tenant-billing',
    workspaceId: 'workspace-1'
  });
  assert.ok(removed >= 1);

  const afterReset = listUsageEvents({
    tenantId: 'tenant-billing',
    workspaceId: 'workspace-1'
  });
  assert.equal(afterReset.length, 0);
}

async function testStripeWebhookIntegration(): Promise<void> {
  upsertSubscription({
    tenantId: 'tenant-stripe',
    workspaceId: 'workspace-1',
    plan: 'growth'
  });
  linkStripeCustomer(
    { tenantId: 'tenant-stripe', workspaceId: 'workspace-1' },
    'cus_stripe_1'
  );

  const signingSecret = 'whsec_test_secret';
  const paidPayload = JSON.stringify({
    id: 'evt_paid_1',
    type: 'invoice.paid',
    created: 1_717_171_717,
    data: {
      object: {
        customer: 'cus_stripe_1'
      }
    }
  });
  const timestamp = String(Math.floor(Date.now() / 1000));
  const paidSig = `t=${timestamp},v1=${computeStripeWebhookSignature(paidPayload, timestamp, signingSecret)}`;

  const paidResult = processStripeWebhook({
    payload: paidPayload,
    signatureHeader: paidSig,
    signingSecret
  });
  assert.equal(paidResult.accepted, true);

  const failurePayload = JSON.stringify({
    id: 'evt_fail_1',
    type: 'invoice.payment_failed',
    created: 1_717_171_718,
    data: {
      object: {
        customer: 'cus_stripe_1'
      }
    }
  });
  const failureSig = `t=${timestamp},v1=${computeStripeWebhookSignature(failurePayload, timestamp, signingSecret)}`;
  const failureResult = processStripeWebhook({
    payload: failurePayload,
    signatureHeader: failureSig,
    signingSecret
  });

  assert.equal(failureResult.accepted, true);
  assert.equal(
    getSubscription({ tenantId: 'tenant-stripe', workspaceId: 'workspace-1' })?.status,
    'past_due'
  );
  assert.equal(listWebhookEvents().length >= 2, true);

  const duplicate = processStripeWebhook({
    payload: failurePayload,
    signatureHeader: failureSig,
    signingSecret
  });
  assert.equal(duplicate.duplicate, true);
}

async function run(): Promise<void> {
  await testUsageMeteringAndTenantIsolation();
  await testHardThrottleEnforcement();
  await testOverageBillPreview();
  await testStripeLinkingAndReset();
  await testStripeWebhookIntegration();
  console.log('saas-billing-core tests passed');
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
