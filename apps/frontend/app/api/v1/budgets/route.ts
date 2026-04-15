import { NextRequest } from 'next/server';
import {
  authorizeRequest,
  loadWorkspaceBudgets,
  scopeFromAuth,
  updateWorkspaceBudget
} from '../../../../lib/backend/api-core';
import { errorJson, okJson, parseJsonBody } from '../../../../lib/backend/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface BudgetPatchBody {
  agentId: string;
  monthlyCeiling: number;
  warningThresholdPct?: number;
}

export async function GET(request: NextRequest): Promise<Response> {
  try {
    const auth = await authorizeRequest(request, '/v1/budgets', 'GET');
    if (!auth) {
      throw new Error('Unauthorized');
    }

    const items = await loadWorkspaceBudgets(scopeFromAuth(auth));
    return okJson({
      items
    });
  } catch (error) {
    return errorJson(error);
  }
}

async function handleWrite(request: NextRequest): Promise<Response> {
  const auth = await authorizeRequest(request, '/v1/budgets', 'PATCH');
  if (!auth) {
    throw new Error('Unauthorized');
  }

  const body = parseJsonBody<BudgetPatchBody>(await request.json());
  const item = await updateWorkspaceBudget(scopeFromAuth(auth), body);
  return okJson({
    item
  });
}

export async function PATCH(request: NextRequest): Promise<Response> {
  try {
    return await handleWrite(request);
  } catch (error) {
    return errorJson(error);
  }
}

export async function POST(request: NextRequest): Promise<Response> {
  try {
    return await handleWrite(request);
  } catch (error) {
    return errorJson(error);
  }
}

