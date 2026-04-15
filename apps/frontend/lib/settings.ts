export interface FrontendRuntimeSettings {
  apiBaseUrl: string;
  refreshIntervalMs: number;
  realtimeEnabled: boolean;
  websocketUrl: string;
  sseUrl?: string;
  preferredCurrency: 'INR' | 'USD';
}

function parsePositiveNumber(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return fallback;
  }

  return parsed;
}

export function loadFrontendSettings(): FrontendRuntimeSettings {
  const apiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL?.trim();
  if (!apiBaseUrl) {
    throw new Error('NEXT_PUBLIC_API_BASE_URL is required for frontend runtime');
  }

  const websocketUrl = process.env.NEXT_PUBLIC_WS_URL?.trim();
  if (!websocketUrl) {
    throw new Error('NEXT_PUBLIC_WS_URL is required for frontend realtime runtime');
  }

  return {
    apiBaseUrl,
    refreshIntervalMs: parsePositiveNumber(process.env.NEXT_PUBLIC_REFRESH_INTERVAL_MS, 30_000),
    realtimeEnabled: process.env.NEXT_PUBLIC_REALTIME !== 'false',
    websocketUrl,
    sseUrl: process.env.NEXT_PUBLIC_SSE_URL,
    preferredCurrency: process.env.NEXT_PUBLIC_CURRENCY === 'USD' ? 'USD' : 'INR'
  };
}
