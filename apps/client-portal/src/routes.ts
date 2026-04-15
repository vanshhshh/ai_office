import { listRequests } from './requests';
import { evaluateServiceStatus } from './status';

export type PortalRoute =
  | '/'
  | '/dashboard'
  | '/agents'
  | '/analytics'
  | '/settings'
  | '/requests'
  | '/status';

type RouteRenderer = () => string;

function renderDashboard(): string {
  const status = evaluateServiceStatus();
  return `<!doctype html><html><body><h1>Client Portal Dashboard</h1><p>State: ${status.state}</p><p>Total Requests: ${status.totalRequests}</p><p>Pending: ${status.pendingRequests}</p></body></html>`;
}

function renderRequests(): string {
  const rows = listRequests()
    .map((request) => `<li>${request.id} | ${request.objective} | ${request.status}</li>`)
    .join('');

  const body = rows.length > 0 ? `<ul>${rows}</ul>` : '<p>No requests submitted.</p>';
  return `<!doctype html><html><body><h1>Client Requests</h1>${body}</body></html>`;
}

function renderStatus(): string {
  const status = evaluateServiceStatus();
  return `<!doctype html><html><body><h1>Service Status</h1><p>${status.state}</p><p>Fulfilled: ${status.fulfilledRequests}</p></body></html>`;
}

function renderSettings(): string {
  const mode = process.env.CLIENT_PORTAL_MODE ?? 'live';
  return `<!doctype html><html><body><h1>Portal Settings</h1><p>Mode: ${mode}</p></body></html>`;
}

const routeTable: Record<PortalRoute, RouteRenderer> = {
  '/': renderDashboard,
  '/dashboard': renderDashboard,
  '/agents': renderRequests,
  '/analytics': renderStatus,
  '/settings': renderSettings,
  '/requests': renderRequests,
  '/status': renderStatus
};

export const routes = Object.keys(routeTable) as PortalRoute[];

export function renderRoute(path: string): string {
  const renderer = routeTable[path as PortalRoute];
  if (renderer) {
    return renderer();
  }

  return `<!doctype html><html><body><h1>Route Not Found</h1><p>${path}</p></body></html>`;
}
