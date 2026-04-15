import { NextRequest } from 'next/server';
import { integrationsCoreController } from '../../../../../../../services/integrations-core/src/controller';
import { authorizeRequest } from '../../../../../lib/backend/api-core';
import { errorJson, okJson } from '../../../../../lib/backend/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest): Promise<Response> {
  try {
    const auth = await authorizeRequest(request, '/v1/integrations/available-toolkits', 'GET');
    if (!auth) {
      throw new Error('Unauthorized');
    }

    const items = await integrationsCoreController.listAvailableToolkits();
    return okJson({
      items
    });
  } catch (error) {
    return errorJson(error);
  }
}
