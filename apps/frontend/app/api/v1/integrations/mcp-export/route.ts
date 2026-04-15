import { NextRequest } from 'next/server';
import { integrationsCoreController } from '../../../../../../../services/integrations-core/src/controller';
import { ApiError, authorizeRequest, scopeFromAuth } from '../../../../../lib/backend/api-core';
import { errorJson, okJson, parseJsonBody } from '../../../../../lib/backend/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface McpExportBody {
  toolkits: string[];
}

function readToolkitList(value: unknown): string[] {
  if (!Array.isArray(value)) {
    throw new ApiError(400, 'toolkits must be an array of strings');
  }

  const toolkits = value
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
  if (toolkits.length === 0) {
    throw new ApiError(400, 'toolkits must include at least one value');
  }

  return toolkits;
}

export async function POST(request: NextRequest): Promise<Response> {
  try {
    const auth = await authorizeRequest(request, '/v1/integrations/mcp-export', 'POST');
    if (!auth) {
      throw new Error('Unauthorized');
    }

    const body = parseJsonBody<McpExportBody>(await request.json());
    const scope = scopeFromAuth(auth);
    const result = await integrationsCoreController.exportMcp({
      tenantId: scope.tenantId,
      workspaceId: scope.workspaceId,
      toolkits: readToolkitList(body.toolkits)
    });

    return okJson(result);
  } catch (error) {
    return errorJson(error);
  }
}
