import { NextRequest } from 'next/server';
import { authorizeRequest, scopeFromAuth } from '../../../../../lib/backend/api-core';
import { enqueueExecutionJob, listExecutionJobs } from '../../../../../lib/backend/execution';
import { errorJson, okJson, parseJsonBody } from '../../../../../lib/backend/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface ExecutionCreateBody {
  agentId: string;
  prompt: string;
}

export async function GET(request: NextRequest): Promise<Response> {
  try {
    const auth = await authorizeRequest(request, '/v1/execution/jobs', 'GET');
    if (!auth) {
      throw new Error('Unauthorized');
    }

    const items = await listExecutionJobs(scopeFromAuth(auth));
    return okJson({
      items
    });
  } catch (error) {
    return errorJson(error);
  }
}

export async function POST(request: NextRequest): Promise<Response> {
  try {
    const auth = await authorizeRequest(request, '/v1/execution/jobs', 'POST');
    if (!auth) {
      throw new Error('Unauthorized');
    }

    const body = parseJsonBody<ExecutionCreateBody>(await request.json());
    const item = await enqueueExecutionJob({
      scope: scopeFromAuth(auth),
      agentId: body.agentId,
      prompt: body.prompt
    });
    return okJson({
      item
    });
  } catch (error) {
    return errorJson(error);
  }
}

