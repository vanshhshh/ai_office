import { NextRequest } from 'next/server';
import { authorizeRequest, scopeFromAuth } from '../../../../../lib/backend/api-core';
import { buildWorkspaceUsageSnapshot } from '../../../../../lib/backend/dashboard';
import { errorJson, okJson } from '../../../../../lib/backend/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest): Promise<Response> {
  try {
    const auth = await authorizeRequest(request, '/v1/billing/usage', 'GET');
    if (!auth) {
      throw new Error('Unauthorized');
    }

    const usage = await buildWorkspaceUsageSnapshot(scopeFromAuth(auth));
    return okJson(usage);
  } catch (error) {
    return errorJson(error);
  }
}

