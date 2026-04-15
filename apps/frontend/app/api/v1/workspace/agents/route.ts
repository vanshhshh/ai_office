import { NextRequest } from 'next/server';
import {
  authorizeRequest,
  loadWorkspaceAgents,
  scopeFromAuth,
  updateWorkspaceAgent
} from '../../../../../lib/backend/api-core';
import { errorJson, okJson, parseJsonBody } from '../../../../../lib/backend/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface AgentPatchBody {
  agentId: string;
  enabled?: boolean;
  autonomyLevel?: 1 | 2 | 3 | 4;
  allowedActions?: string[];
}

export async function GET(request: NextRequest): Promise<Response> {
  try {
    const auth = await authorizeRequest(request, '/v1/workspace/agents', 'GET');
    if (!auth) {
      throw new Error('Unauthorized');
    }

    const items = await loadWorkspaceAgents(scopeFromAuth(auth));
    return okJson({
      items
    });
  } catch (error) {
    return errorJson(error);
  }
}

export async function PATCH(request: NextRequest): Promise<Response> {
  try {
    const auth = await authorizeRequest(request, '/v1/workspace/agents', 'PATCH');
    if (!auth) {
      throw new Error('Unauthorized');
    }

    const body = parseJsonBody<AgentPatchBody>(await request.json());
    const updated = await updateWorkspaceAgent(scopeFromAuth(auth), body);
    return okJson({
      item: updated
    });
  } catch (error) {
    return errorJson(error);
  }
}

