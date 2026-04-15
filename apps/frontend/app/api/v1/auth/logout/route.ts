import { NextRequest } from 'next/server';
import { errorJson, okJson } from '../../../../../lib/backend/http';
import { clearSessionCookies } from '../../../../../lib/backend/session-cookies';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(_request: NextRequest): Promise<Response> {
  try {
    const response = okJson({
      loggedOut: true
    });
    clearSessionCookies(response);
    return response;
  } catch (error) {
    return errorJson(error);
  }
}

