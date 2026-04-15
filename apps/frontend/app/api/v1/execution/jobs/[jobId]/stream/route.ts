import { NextRequest } from 'next/server';
import { ApiError, authorizeRequest, scopeFromAuth } from '../../../../../../../lib/backend/api-core';
import { syncExecutionJob } from '../../../../../../../lib/backend/execution';
import { errorJson } from '../../../../../../../lib/backend/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

export async function GET(
  request: NextRequest,
  context: {
    params: Promise<{ jobId: string }>;
  }
): Promise<Response> {
  try {
    const auth = await authorizeRequest(request, '/v1/execution/jobs', 'GET');
    if (!auth) {
      throw new ApiError(401, 'Unauthorized');
    }

    const scope = scopeFromAuth(auth);
    const { jobId } = await context.params;
    const encoder = new TextEncoder();
    let cancelled = false;

    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        const emit = (event: string, payload: unknown): void => {
          controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`));
        };

        emit('open', {
          jobId,
          timestamp: new Date().toISOString()
        });

        for (let attempt = 0; attempt < 180 && !cancelled; attempt += 1) {
          const job = await syncExecutionJob(scope, jobId);
          if (!job) {
            emit('error', {
              message: `Execution job ${jobId} not found`
            });
            break;
          }

          emit('job', job);

          if (job.status === 'completed' || job.status === 'failed') {
            emit('end', {
              status: job.status
            });
            break;
          }

          await sleep(1000);
        }

        controller.close();
      },
      cancel() {
        cancelled = true;
      }
    });

    return new Response(stream, {
      headers: {
        'content-type': 'text/event-stream',
        'cache-control': 'no-cache, no-transform',
        connection: 'keep-alive'
      }
    });
  } catch (error) {
    return errorJson(error);
  }
}

