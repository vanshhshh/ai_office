import { NextRequest } from 'next/server';
import {
  authorizeRequest,
  createWorkspaceGoal,
  loadWorkspaceGoals,
  scopeFromAuth,
  updateWorkspaceGoal
} from '../../../../lib/backend/api-core';
import { errorJson, okJson, parseJsonBody } from '../../../../lib/backend/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface GoalCreateBody {
  agentId: string;
  title: string;
  targetValue: number;
  budgetLimit: number;
}

interface GoalPatchBody {
  goalId: string;
  title?: string;
  targetValue?: number;
  currentValue?: number;
  budgetLimit?: number;
  status?: 'active' | 'at_risk' | 'completed' | 'paused';
}

export async function GET(request: NextRequest): Promise<Response> {
  try {
    const auth = await authorizeRequest(request, '/v1/goals', 'GET');
    if (!auth) {
      throw new Error('Unauthorized');
    }

    const items = await loadWorkspaceGoals(scopeFromAuth(auth));
    return okJson({
      items
    });
  } catch (error) {
    return errorJson(error);
  }
}

export async function POST(request: NextRequest): Promise<Response> {
  try {
    const auth = await authorizeRequest(request, '/v1/goals', 'POST');
    if (!auth) {
      throw new Error('Unauthorized');
    }

    const body = parseJsonBody<GoalCreateBody>(await request.json());
    const item = await createWorkspaceGoal(scopeFromAuth(auth), body);
    return okJson({
      item
    });
  } catch (error) {
    return errorJson(error);
  }
}

export async function PATCH(request: NextRequest): Promise<Response> {
  try {
    const auth = await authorizeRequest(request, '/v1/goals', 'PATCH');
    if (!auth) {
      throw new Error('Unauthorized');
    }

    const body = parseJsonBody<GoalPatchBody>(await request.json());
    const item = await updateWorkspaceGoal(scopeFromAuth(auth), body);
    return okJson({
      item
    });
  } catch (error) {
    return errorJson(error);
  }
}

