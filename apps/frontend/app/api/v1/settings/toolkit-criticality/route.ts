import { NextRequest } from 'next/server';
import {
  authorizeRequest,
  deleteToolkitCriticalityOverrideRecord,
  loadToolkitCriticalityOverrides,
  scopeFromAuth
} from '../../../../../lib/backend/api-core';
import { errorJson, okJson, parseJsonBody } from '../../../../../lib/backend/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface DeleteBody {
  agentId: string;
  toolkitSlug: string;
}

export async function GET(request: NextRequest): Promise<Response> {
  try {
    const auth = await authorizeRequest(request, '/v1/settings/toolkit-criticality', 'GET');
    if (!auth) {
      throw new Error('Unauthorized');
    }

    const agentId = request.nextUrl.searchParams.get('agentId') ?? undefined;
    const items = await loadToolkitCriticalityOverrides(scopeFromAuth(auth), {
      agentId
    });
    return okJson({
      items
    });
  } catch (error) {
    return errorJson(error);
  }
}

export async function DELETE(request: NextRequest): Promise<Response> {
  try {
    const auth = await authorizeRequest(request, '/v1/settings/toolkit-criticality', 'DELETE');
    if (!auth) {
      throw new Error('Unauthorized');
    }

    const body = parseJsonBody<DeleteBody>(await request.json());
    const result = await deleteToolkitCriticalityOverrideRecord(scopeFromAuth(auth), body);
    return okJson(result);
  } catch (error) {
    return errorJson(error);
  }
}
