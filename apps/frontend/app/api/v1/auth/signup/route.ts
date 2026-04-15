import { NextRequest } from 'next/server';
import {
  bootstrapWorkspaceSelection,
  loadWorkspaceStatus,
  signupAccount
} from '../../../../../lib/backend/api-core';
import { listMarketplaceAgentCatalog } from '../../../../../lib/backend/agent-catalog';
import { errorJson, okJson, parseJsonBody } from '../../../../../lib/backend/http';
import { applySessionCookies } from '../../../../../lib/backend/session-cookies';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface SignupBody {
  email: string;
  password: string;
  workspaceName: string;
  tenantName?: string;
  selectedAgentIds?: string[];
}

export async function POST(request: NextRequest): Promise<Response> {
  try {
    const body = parseJsonBody<SignupBody>(await request.json());
    const created = await signupAccount({
      email: body.email,
      password: body.password,
      workspaceName: body.workspaceName,
      tenantName: body.tenantName
    });

    const selectedAgentIds =
      Array.isArray(body.selectedAgentIds) && body.selectedAgentIds.length > 0
        ? body.selectedAgentIds
        : listMarketplaceAgentCatalog()
            .slice(0, 8)
            .map((agent) => agent.id);

    await bootstrapWorkspaceSelection(
      {
        tenantId: created.tenantId,
        workspaceId: created.workspaceId
      },
      selectedAgentIds
    );

    const workspaceStatus = await loadWorkspaceStatus({
      tenantId: created.tenantId,
      workspaceId: created.workspaceId
    });

    const response = okJson({
      tenantId: created.tenantId,
      workspaceId: created.workspaceId,
      selectedAgentIds,
      workspaceStatus
    });
    applySessionCookies(response, created);
    return response;
  } catch (error) {
    return errorJson(error);
  }
}

