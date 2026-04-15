import { NextRequest } from 'next/server';
import {
  authorizeRequest,
  loadMarketplaceSelection,
  loadWorkspaceAgents,
  saveMarketplaceSelection,
  scopeFromAuth
} from '../../../../../lib/backend/api-core';
import { errorJson, okJson, parseJsonBody } from '../../../../../lib/backend/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface MarketplaceSelectionBody {
  selectedAgentIds: string[];
}

export async function GET(request: NextRequest): Promise<Response> {
  try {
    const auth = await authorizeRequest(request, '/v1/marketplace/selection', 'GET');
    if (!auth) {
      throw new Error('Unauthorized');
    }

    const scope = scopeFromAuth(auth);
    const selectedAgentIds = await loadMarketplaceSelection(scope);
    const agents = await loadWorkspaceAgents(scope);

    return okJson({
      selectedAgentIds,
      agents
    });
  } catch (error) {
    return errorJson(error);
  }
}

export async function POST(request: NextRequest): Promise<Response> {
  try {
    const auth = await authorizeRequest(request, '/v1/marketplace/selection', 'POST');
    if (!auth) {
      throw new Error('Unauthorized');
    }

    const body = parseJsonBody<MarketplaceSelectionBody>(await request.json());
    const scope = scopeFromAuth(auth);
    const selectedAgentIds = await saveMarketplaceSelection(scope, body.selectedAgentIds ?? []);
    const agents = await loadWorkspaceAgents(scope);

    return okJson({
      selectedAgentIds,
      agents
    });
  } catch (error) {
    return errorJson(error);
  }
}

