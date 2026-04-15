import { NextRequest } from 'next/server';
import {
  authorizeRequest,
  loadAuditEvents,
  scopeFromAuth
} from '../../../../../lib/backend/api-core';
import { errorJson, okJson } from '../../../../../lib/backend/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest): Promise<Response> {
  try {
    const auth = await authorizeRequest(request, '/v1/audit/events', 'GET');
    if (!auth) {
      throw new Error('Unauthorized');
    }

    const items = await loadAuditEvents(scopeFromAuth(auth));
    return okJson({
      items
    });
  } catch (error) {
    return errorJson(error);
  }
}

