import { NextRequest } from 'next/server';
import {
  authorizeRequest,
  loadMarketplaceSelection,
  loadWorkspaceStatus,
  scopeFromAuth
} from '../../../../../lib/backend/api-core';
import { errorJson, okJson } from '../../../../../lib/backend/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest): Promise<Response> {
  try {
    const auth = await authorizeRequest(request, '/v1/workspace/status', 'GET', true);
    if (!auth) {
      return okJson({ authenticated: false }, 200);
    }

    const scope = scopeFromAuth(auth);
    const workspaceStatus = await loadWorkspaceStatus(scope);
    const selectedAgentIds = await loadMarketplaceSelection(scope);

    return okJson({
      authenticated: true,
      userId: auth.userId,
      email: auth.email,
      tenantId: auth.tenantId,
      workspaceId: auth.workspaceId,
      roles: auth.roles,
      workspaceStatus,
      selectedAgentIds
    });
  } catch (error) {
    return errorJson(error);
  }
}
