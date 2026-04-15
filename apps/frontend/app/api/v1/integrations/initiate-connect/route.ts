import { NextRequest } from 'next/server';
import { integrationsCoreController } from '../../../../../../../services/integrations-core/src/controller';
import { ApiError, authorizeRequest, scopeFromAuth } from '../../../../../lib/backend/api-core';
import { errorJson, okJson, parseJsonBody } from '../../../../../lib/backend/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface InitiateConnectBody {
  toolkitSlug: string;
  callbackUrl?: string;
  authConfigId?: string;
  scopes?: string[];
}

function readRequiredToolkitSlug(value: unknown): string {
  const toolkitSlug = typeof value === 'string' ? value.trim() : '';
  if (!toolkitSlug) {
    throw new ApiError(400, 'toolkitSlug is required');
  }

  return toolkitSlug;
}

export async function POST(request: NextRequest): Promise<Response> {
  let requestedToolkitSlug: string | undefined;
  try {
    const auth = await authorizeRequest(request, '/v1/integrations/initiate-connect', 'POST');
    if (!auth) {
      throw new Error('Unauthorized');
    }

    const body = parseJsonBody<InitiateConnectBody>(await request.json());
    requestedToolkitSlug = readRequiredToolkitSlug(body.toolkitSlug);
    const scope = scopeFromAuth(auth);
    const record = await integrationsCoreController.initiateConnect({
      tenantId: scope.tenantId,
      workspaceId: scope.workspaceId,
      toolkitSlug: requestedToolkitSlug,
      callbackUrl: typeof body.callbackUrl === 'string' ? body.callbackUrl : undefined,
      authConfigId: typeof body.authConfigId === 'string' ? body.authConfigId : undefined,
      scopes: Array.isArray(body.scopes)
        ? body.scopes.filter((item): item is string => typeof item === 'string')
        : undefined
    });

    return okJson(record);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message.includes("Couldn't fetch Toolkit with slug")) {
      return errorJson(
        new ApiError(
          502,
          `Toolkit '${requestedToolkitSlug ?? 'unknown'}' is unavailable from Composio right now. Check COMPOSIO_API_KEY/COMPOSIO_HOST and refresh toolkits before retrying.`
        )
      );
    }
    if (message.includes('COMPOSIO_API_KEY is not configured')) {
      return errorJson(
        new ApiError(503, 'COMPOSIO_API_KEY is missing on the server. Integrations cannot be connected.')
      );
    }
    return errorJson(error);
  }
}
