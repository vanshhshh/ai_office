import {
  PostgresStateStore,
  type SqlClient
} from '../../../../packages/persistence-backplane/src';
import type {
  BillingPersistenceAdapter,
  StripeWebhookEventRecord,
  TenantSubscription,
  UsageEvent
} from './service';

export class BillingPostgresPersistenceAdapter implements BillingPersistenceAdapter {
  constructor(private readonly store: PostgresStateStore) {}

  async upsertSubscription(subscription: TenantSubscription): Promise<void> {
    await this.store.upsertSubscription(
      {
        tenantId: subscription.tenantId,
        workspaceId: subscription.workspaceId
      },
      {
        tenantId: subscription.tenantId,
        workspaceId: subscription.workspaceId,
        plan: subscription.plan,
        status: subscription.status,
        stripeCustomerId: subscription.stripeCustomerId,
        baseFee: subscription.baseFee,
        currency: subscription.currency,
        hardThrottle: subscription.hardThrottle
      }
    );
  }

  async appendUsageEvent(event: UsageEvent): Promise<void> {
    await this.store.appendUsageEvent(
      {
        tenantId: event.tenantId,
        workspaceId: event.workspaceId
      },
      {
        id: event.id,
        tenantId: event.tenantId,
        workspaceId: event.workspaceId,
        metric: event.metric,
        quantity: event.quantity,
        source: event.source
      }
    );
  }

  async appendWebhookEvent(_event: StripeWebhookEventRecord): Promise<void> {
    // Webhook events can be stored in dedicated webhook tables/queues.
  }
}

export function createBillingPostgresPersistenceAdapter(client: SqlClient): BillingPostgresPersistenceAdapter {
  return new BillingPostgresPersistenceAdapter(new PostgresStateStore(client));
}
