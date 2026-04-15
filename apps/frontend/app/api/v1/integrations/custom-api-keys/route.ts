import { NextRequest } from 'next/server';
import { integrationsCoreController } from '../../../../../../../services/integrations-core/src/controller';
import { ApiError, authorizeRequest, scopeFromAuth } from '../../../../../lib/backend/api-core';
import { errorJson, okJson, parseJsonBody } from '../../../../../lib/backend/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface CustomApiKeyBody {
  integrationSlug: string;
  label: string;
  apiKey: string;
}

interface CustomApiKeyDeleteBody {
  integrationSlug: string;
}

function readRequiredString(value: unknown, field: string): string {
  const normalized = typeof value === 'string' ? value.trim() : '';
  if (!normalized) {
    throw new ApiError(400, `${field} is required`);
  }

  return normalized;
}

export async function GET(request: NextRequest): Promise<Response> {
  try {
    const auth = await authorizeRequest(request, '/v1/integrations/custom-api-keys', 'GET');
    if (!auth) {
      throw new Error('Unauthorized');
    }

    const scope = scopeFromAuth(auth);
    const items = await integrationsCoreController.listCustomApiKeys({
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

export async function POST(request: NextRequest): Promise<Response> {
  try {
    const auth = await authorizeRequest(request, '/v1/integrations/custom-api-keys', 'POST');
    if (!auth) {
      throw new Error('Unauthorized');
    }

    const body = parseJsonBody<CustomApiKeyBody>(await request.json());
    const scope = scopeFromAuth(auth);
    const record = await integrationsCoreController.upsertCustomApiKey({
      tenantId: scope.tenantId,
      workspaceId: scope.workspaceId,
      integrationSlug: readRequiredString(body.integrationSlug, 'integrationSlug'),
      label: readRequiredString(body.label, 'label'),
      apiKey: readRequiredString(body.apiKey, 'apiKey')
    });

    return okJson(record);
  } catch (error) {
    return errorJson(error);
  }
}

export async function DELETE(request: NextRequest): Promise<Response> {
  try {
    const auth = await authorizeRequest(request, '/v1/integrations/custom-api-keys', 'DELETE');
    if (!auth) {
      throw new Error('Unauthorized');
    }

    const body = parseJsonBody<CustomApiKeyDeleteBody>(await request.json());
    const scope = scopeFromAuth(auth);
    const revoked = await integrationsCoreController.revokeCustomApiKey({
      tenantId: scope.tenantId,
      workspaceId: scope.workspaceId,
      integrationSlug: readRequiredString(body.integrationSlug, 'integrationSlug')
    });

    return okJson({
      revoked
    });
  } catch (error) {
    return errorJson(error);
  }
}
