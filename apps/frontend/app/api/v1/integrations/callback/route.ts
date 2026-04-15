import { NextRequest } from 'next/server';
import { integrationsCoreController } from '../../../../../../../services/integrations-core/src/controller';
import { ApiError, authorizeRequest, scopeFromAuth } from '../../../../../lib/backend/api-core';
import { errorJson, okJson } from '../../../../../lib/backend/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function readRequiredConnectionId(value: string | null): string {
  const connectionId = value?.trim() ?? '';
  if (!connectionId) {
    throw new ApiError(400, 'connectionId is required');
  }

  return connectionId;
}

export async function GET(request: NextRequest): Promise<Response> {
  try {
    const auth = await authorizeRequest(request, '/v1/integrations/callback', 'GET');
    if (!auth) {
      throw new Error('Unauthorized');
    }

    const scope = scopeFromAuth(auth);
    const connectionId = readRequiredConnectionId(request.nextUrl.searchParams.get('connectionId'));
    const toolkitSlug = request.nextUrl.searchParams.get('toolkitSlug')?.trim() || undefined;
    const status = request.nextUrl.searchParams.get('status')?.trim() || undefined;

    const record = await integrationsCoreController.callback({
      tenantId: scope.tenantId,
      workspaceId: scope.workspaceId,
      connectionId,
      toolkitSlug,
      status
    });

    return okJson(record);
  } catch (error) {
    return errorJson(error);
  }
}
