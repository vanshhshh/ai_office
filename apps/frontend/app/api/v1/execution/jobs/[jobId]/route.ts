import { NextRequest } from 'next/server';
import { authorizeRequest, scopeFromAuth } from '../../../../../../lib/backend/api-core';
import { syncExecutionJob } from '../../../../../../lib/backend/execution';
import { ApiError } from '../../../../../../lib/backend/api-core';
import { errorJson, okJson } from '../../../../../../lib/backend/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  context: {
    params: Promise<{ jobId: string }>;
  }
): Promise<Response> {
  try {
    const auth = await authorizeRequest(request, '/v1/execution/jobs', 'GET');
    if (!auth) {
      throw new Error('Unauthorized');
    }

    const { jobId } = await context.params;
    const item = await syncExecutionJob(scopeFromAuth(auth), jobId);
    if (!item) {
      throw new ApiError(404, `Execution job ${jobId} not found`);
    }

    return okJson({
      item
    });
  } catch (error) {
    return errorJson(error);
  }
}

