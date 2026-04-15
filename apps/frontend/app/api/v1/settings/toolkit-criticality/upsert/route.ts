import { NextRequest } from 'next/server';
import { authorizeRequest, scopeFromAuth, upsertToolkitCriticalityOverrideRecord } from '../../../../../../lib/backend/api-core';
import { errorJson, okJson, parseJsonBody } from '../../../../../../lib/backend/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface UpsertBody {
  agentId: string;
  toolkitSlug: string;
  level: 'critical' | 'high' | 'medium' | 'low';
  updatedBy?: string;
}

export async function POST(request: NextRequest): Promise<Response> {
  try {
    const auth = await authorizeRequest(request, '/v1/settings/toolkit-criticality/upsert', 'POST');
    if (!auth) {
      throw new Error('Unauthorized');
    }

    const body = parseJsonBody<UpsertBody>(await request.json());
    const item = await upsertToolkitCriticalityOverrideRecord(scopeFromAuth(auth), body);
    return okJson({
      item
    });
  } catch (error) {
    return errorJson(error);
  }
}
