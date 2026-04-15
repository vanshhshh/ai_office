import { NextRequest } from 'next/server';
import { integrationsCoreController } from '../../../../../../../services/integrations-core/src/controller';
import { ApiError, authorizeRequest, scopeFromAuth } from '../../../../../lib/backend/api-core';
import { errorJson, okJson, parseJsonBody } from '../../../../../lib/backend/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface ReconnectBody {
  toolkitSlug?: string;
  connectionId?: string;
  callbackUrl?: string;
  authConfigId?: string;
  scopes?: string[];
}

function readOptionalTrimmedString(value: unknown): string | undefined {
  if (typeof value !== 'string') {
    return undefined;
  }

  const normalized = value.trim();
  return normalized.length > 0 ? normalized : undefined;
}

export async function POST(request: NextRequest): Promise<Response> {
  let requestedToolkitSlug: string | undefined;
  try {
    const auth = await authorizeRequest(request, '/v1/integrations/reconnect', 'POST');
    if (!auth) {
      throw new Error('Unauthorized');
    }

    const body = parseJsonBody<ReconnectBody>(await request.json());
    const scope = scopeFromAuth(auth);
    const toolkitSlug = readOptionalTrimmedString(body.toolkitSlug);
    requestedToolkitSlug = toolkitSlug;
    const connectionId = readOptionalTrimmedString(body.connectionId);
    if (!toolkitSlug && !connectionId) {
      throw new ApiError(400, 'toolkitSlug or connectionId is required');
    }

    const record = await integrationsCoreController.reconnect({
      tenantId: scope.tenantId,
      workspaceId: scope.workspaceId,
      toolkitSlug,
      connectionId,
      callbackUrl: readOptionalTrimmedString(body.callbackUrl),
      authConfigId: readOptionalTrimmedString(body.authConfigId),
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
