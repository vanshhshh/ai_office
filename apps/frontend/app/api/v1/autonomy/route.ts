import { NextRequest } from 'next/server';
import { authorizeRequest, scopeFromAuth } from '../../../../lib/backend/api-core';
import { buildAutonomySummary } from '../../../../lib/backend/dashboard';
import { errorJson, okJson } from '../../../../lib/backend/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest): Promise<Response> {
  try {
    const auth = await authorizeRequest(request, '/v1/autonomy', 'GET');
    if (!auth) {
      throw new Error('Unauthorized');
    }

    const summary = await buildAutonomySummary(scopeFromAuth(auth));
    return okJson(summary);
  } catch (error) {
    return errorJson(error);
  }
}

