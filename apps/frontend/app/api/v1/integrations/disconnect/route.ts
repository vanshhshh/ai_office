import { NextRequest } from 'next/server';
import { integrationsCoreController } from '../../../../../../../services/integrations-core/src/controller';
import { ApiError, authorizeRequest, scopeFromAuth } from '../../../../../lib/backend/api-core';
import { errorJson, okJson, parseJsonBody } from '../../../../../lib/backend/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface DisconnectBody {
  connectionId: string;
}

function readRequiredConnectionId(value: unknown): string {
  const connectionId = typeof value === 'string' ? value.trim() : '';
  if (!connectionId) {
    throw new ApiError(400, 'connectionId is required');
  }

  return connectionId;
}

export async function DELETE(request: NextRequest): Promise<Response> {
  try {
    const auth = await authorizeRequest(request, '/v1/integrations/disconnect', 'DELETE');
    if (!auth) {
      throw new Error('Unauthorized');
    }

    const body = parseJsonBody<DisconnectBody>(await request.json());
    const scope = scopeFromAuth(auth);
    const disconnected = await integrationsCoreController.disconnect({
      tenantId: scope.tenantId,
      workspaceId: scope.workspaceId,
      connectionId: readRequiredConnectionId(body.connectionId)
    });

    return okJson({
      disconnected
    });
  } catch (error) {
    return errorJson(error);
  }
}
