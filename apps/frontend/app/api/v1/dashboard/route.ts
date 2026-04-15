import { NextRequest } from 'next/server';
import { authorizeRequest, scopeFromAuth } from '../../../../lib/backend/api-core';
import { loadControlPlaneSnapshot } from '../../../../lib/backend/dashboard';
import { errorJson, okJson } from '../../../../lib/backend/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest): Promise<Response> {
  try {
    const auth = await authorizeRequest(request, '/v1/dashboard', 'GET');
    if (!auth) {
      throw new Error('Unauthorized');
    }

    const scope = scopeFromAuth(auth);
    const snapshot = await loadControlPlaneSnapshot(scope);

    return okJson({
      ...snapshot.dashboard,
      workspaceStatus: snapshot.workspaceStatus,
      goals: snapshot.goals,
      budgets: snapshot.budgets,
      agentsConfig: snapshot.agents,
      auditEvents: snapshot.auditEvents,
      autonomy: snapshot.autonomy
    });
  } catch (error) {
    return errorJson(error);
  }
}

