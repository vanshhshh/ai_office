import { NextRequest } from 'next/server';
import {
  loadWorkspaceStatus,
  loginAccount,
  saveMarketplaceSelection
} from '../../../../../lib/backend/api-core';
import { errorJson, okJson, parseJsonBody } from '../../../../../lib/backend/http';
import { applySessionCookies } from '../../../../../lib/backend/session-cookies';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface LoginBody {
  email: string;
  password: string;
  selectedAgentIds?: string[];
}

export async function POST(request: NextRequest): Promise<Response> {
  try {
    const body = parseJsonBody<LoginBody>(await request.json());
    const login = await loginAccount({
      email: body.email,
      password: body.password
    });

    if (Array.isArray(body.selectedAgentIds) && body.selectedAgentIds.length > 0) {
      await saveMarketplaceSelection(
        {
          tenantId: login.tenantId,
          workspaceId: login.workspaceId
        },
        body.selectedAgentIds
      );
    }

    const workspaceStatus = await loadWorkspaceStatus({
      tenantId: login.tenantId,
      workspaceId: login.workspaceId
    });

    const response = okJson({
      tenantId: login.tenantId,
      workspaceId: login.workspaceId,
      workspaceStatus
    });
    applySessionCookies(response, login);
    return response;
  } catch (error) {
    return errorJson(error);
  }
}

