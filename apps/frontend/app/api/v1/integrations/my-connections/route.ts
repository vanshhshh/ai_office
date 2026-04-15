import { NextRequest } from 'next/server';
import { integrationsCoreController } from '../../../../../../../services/integrations-core/src/controller';
import { authorizeRequest, scopeFromAuth } from '../../../../../lib/backend/api-core';
import { errorJson, okJson } from '../../../../../lib/backend/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest): Promise<Response> {
  try {
    const auth = await authorizeRequest(request, '/v1/integrations/my-connections', 'GET');
    if (!auth) {
      throw new Error('Unauthorized');
    }

    const scope = scopeFromAuth(auth);
    const items = await integrationsCoreController.myConnections({
      tenantId: scope.tenantId,
      workspaceId: scope.workspaceId
    });

    return okJson({
      items
    });
  } catch (error) {
    return errorJson(error);
  }
}
