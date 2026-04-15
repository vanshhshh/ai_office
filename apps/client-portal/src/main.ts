import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderRoute } from './routes';

export function bootstrapApp(routePath = process.env.CLIENT_PORTAL_ROUTE ?? '/dashboard'): string {
  return renderRoute(routePath);
}

function isDirectExecution(): boolean {
  const entry = process.argv[1];
  if (!entry) {
    return false;
  }

  return path.resolve(fileURLToPath(import.meta.url)) === path.resolve(entry);
}

if (isDirectExecution()) {
  const rendered = bootstrapApp();
  console.log(rendered);
}
