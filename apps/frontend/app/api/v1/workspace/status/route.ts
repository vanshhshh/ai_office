import { NextRequest } from 'next/server';
import {
  authorizeRequest,
  loadWorkspaceStatus,
  scopeFromAuth
} from '../../../../../lib/backend/api-core';
import { errorJson, okJson } from '../../../../../lib/backend/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest): Promise<Response> {
  try {
    const auth = await authorizeRequest(request, '/v1/workspace/status', 'GET');
    if (!auth) {
      throw new Error('Unauthorized');
    }

    const workspaceStatus = await loadWorkspaceStatus(scopeFromAuth(auth));
    return okJson(workspaceStatus);
  } catch (error) {
    return errorJson(error);
  }
}

