import { NextRequest } from 'next/server';
import { saasBillingCoreController } from '../../../../../../../services/operations-finance-engine/saas-billing-core/src/controller';
import { authorizeRequest, scopeFromAuth } from '../../../../../lib/backend/api-core';
import { errorJson, okJson } from '../../../../../lib/backend/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest): Promise<Response> {
  try {
    const auth = await authorizeRequest(request, '/v1/billing/portal-session', 'POST');
    if (!auth) {
      throw new Error('Unauthorized');
    }

    const origin = request.headers.get('origin') ?? 'http://localhost:3000';
    const session = await saasBillingCoreController.createBillingPortalSession({
      tenantId: auth.tenantId,
      workspaceId: auth.workspaceId,
      returnUrl: `${origin}/control-plane/dashboard`
    });

    return okJson({
      accepted: session.created,
      provider: session.provider,
      sessionId: session.sessionId,
      url: session.url,
      reason: session.reason
    });
  } catch (error) {
    return errorJson(error);
  }
}
