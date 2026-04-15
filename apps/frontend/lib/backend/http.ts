import { NextResponse } from 'next/server';
import { ApiError } from './api-core';

export function okJson<T>(payload: T, status = 200): NextResponse {
  return NextResponse.json(payload, {
    status,
    headers: {
      'cache-control': 'no-store'
    }
  });
}

export function errorJson(error: unknown): NextResponse {
  if (error instanceof ApiError) {
    return NextResponse.json(
      {
        message: error.message,
        status: error.status,
        details: error.details
      },
      {
        status: error.status,
        headers: {
          'cache-control': 'no-store'
        }
      }
    );
  }

  const message = error instanceof Error ? error.message : 'Internal server error';
  if (message.toLowerCase().includes('missing authentication token')) {
    return NextResponse.json(
      {
        message,
        status: 401
      },
      {
        status: 401,
        headers: {
          'cache-control': 'no-store'
        }
      }
    );
  }

  if (
    message.includes('ETIMEDOUT') ||
    message.includes('ECONNREFUSED') ||
    message.includes('ENETUNREACH') ||
    message.toLowerCase().includes('self-signed certificate')
  ) {
    return NextResponse.json(
      {
        message: `Database connectivity failure: ${message}`,
        status: 503
      },
      {
        status: 503,
        headers: {
          'cache-control': 'no-store'
        }
      }
    );
  }

  if (
    message.includes('Tenant or user not found') ||
    message.toLowerCase().includes('password authentication failed')
  ) {
    return NextResponse.json(
      {
        message: `Database authentication failure: ${message}. Check DATABASE_URL username/password/pooler host.`,
        status: 503
      },
      {
        status: 503,
        headers: {
          'cache-control': 'no-store'
        }
      }
    );
  }

  return NextResponse.json(
    {
      message,
      status: 500
    },
    {
      status: 500,
      headers: {
        'cache-control': 'no-store'
      }
    }
  );
}

export function parseJsonBody<T>(value: unknown): T {
  if (!value || typeof value !== 'object') {
    throw new ApiError(400, 'Invalid JSON body');
  }

  return value as T;
}
