export interface StripeMeterEventInput {
  customerId: string;
  eventName: string;
  value: number;
  timestamp: number;
  identifier: string;
}

export interface StripeMeterEventResult {
  accepted: boolean;
  provider: 'stripe';
  eventId?: string;
  reason: string;
}

export interface StripePortalSessionInput {
  customerId: string;
  returnUrl: string;
}

export interface StripePortalSessionResult {
  accepted: boolean;
  provider: 'stripe';
  sessionId?: string;
  url?: string;
  reason: string;
}

export interface StripeBillingAdapter {
  sendMeterEvent(input: StripeMeterEventInput): Promise<StripeMeterEventResult>;
  createPortalSession(input: StripePortalSessionInput): Promise<StripePortalSessionResult>;
}

let stripeBillingAdapter: StripeBillingAdapter | undefined;

function stripeApiBaseUrl(): string {
  return process.env.STRIPE_API_BASE_URL ?? 'https://api.stripe.com';
}

function stripeSecretKey(): string {
  const key = process.env.STRIPE_SECRET_KEY?.trim();
  if (!key) {
    throw new Error('STRIPE_SECRET_KEY is required for Stripe billing integration');
  }

  return key;
}

async function stripeFormRequest(input: {
  path: string;
  body: URLSearchParams;
}): Promise<{ ok: boolean; status: number; json: Record<string, unknown> }> {
  const response = await fetch(`${stripeApiBaseUrl()}${input.path}`, {
    method: 'POST',
    headers: {
      authorization: `Bearer ${stripeSecretKey()}`,
      'content-type': 'application/x-www-form-urlencoded'
    },
    body: input.body.toString()
  });

  const json = (await response
    .json()
    .catch(() => ({ error: { message: 'Unable to parse Stripe response body' } }))) as Record<
    string,
    unknown
  >;

  return {
    ok: response.ok,
    status: response.status,
    json
  };
}

const defaultAdapter: StripeBillingAdapter = {
  async sendMeterEvent(input: StripeMeterEventInput): Promise<StripeMeterEventResult> {
    const body = new URLSearchParams();
    body.set('event_name', input.eventName);
    body.set('identifier', input.identifier);
    body.set('payload[stripe_customer_id]', input.customerId);
    body.set('payload[value]', String(Math.max(0, input.value)));
    body.set('payload[timestamp]', String(Math.max(0, Math.floor(input.timestamp))));

    try {
      const response = await stripeFormRequest({
        path: '/v1/billing/meter_events',
        body
      });

      if (!response.ok) {
        const errorObj = response.json.error as { message?: string } | undefined;
        return {
          accepted: false,
          provider: 'stripe',
          reason:
            errorObj?.message ??
            `Stripe meter event API request failed (status=${response.status})`
        };
      }

      const eventId =
        typeof response.json.id === 'string' && response.json.id.length > 0
          ? response.json.id
          : undefined;
      return {
        accepted: true,
        provider: 'stripe',
        eventId,
        reason: 'Stripe meter event accepted'
      };
    } catch (error) {
      return {
        accepted: false,
        provider: 'stripe',
        reason: error instanceof Error ? error.message : 'Stripe meter event request failed'
      };
    }
  },

  async createPortalSession(
    input: StripePortalSessionInput
  ): Promise<StripePortalSessionResult> {
    const body = new URLSearchParams();
    body.set('customer', input.customerId);
    body.set('return_url', input.returnUrl);

    try {
      const response = await stripeFormRequest({
        path: '/v1/billing_portal/sessions',
        body
      });

      if (!response.ok) {
        const errorObj = response.json.error as { message?: string } | undefined;
        return {
          accepted: false,
          provider: 'stripe',
          reason:
            errorObj?.message ??
            `Stripe portal session request failed (status=${response.status})`
        };
      }

      return {
        accepted: true,
        provider: 'stripe',
        sessionId:
          typeof response.json.id === 'string' ? response.json.id : undefined,
        url:
          typeof response.json.url === 'string' ? response.json.url : undefined,
        reason: 'Stripe portal session created'
      };
    } catch (error) {
      return {
        accepted: false,
        provider: 'stripe',
        reason: error instanceof Error ? error.message : 'Stripe portal session request failed'
      };
    }
  }
};

function resolveAdapter(): StripeBillingAdapter {
  return stripeBillingAdapter ?? defaultAdapter;
}

export function setStripeBillingAdapter(adapter?: StripeBillingAdapter): void {
  stripeBillingAdapter = adapter;
}

export async function sendStripeMeterEvent(
  input: StripeMeterEventInput
): Promise<StripeMeterEventResult> {
  return resolveAdapter().sendMeterEvent(input);
}

export async function createStripePortalSession(
  input: StripePortalSessionInput
): Promise<StripePortalSessionResult> {
  return resolveAdapter().createPortalSession(input);
}
