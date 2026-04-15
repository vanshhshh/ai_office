import { validateProductionStartup } from '../../../../packages/persistence-backplane/src/runtime-health';
import { buildAgent } from './agent';
import {
  BROWSER_RUNTIME_QUEUE_NAME,
  getBrowserRuntimeMode,
  startBrowserRuntimeWorker
} from './service';

async function main(): Promise<void> {
  await validateProductionStartup();
  await startBrowserRuntimeWorker();
  const agent = buildAgent();
  const runtimeMode = getBrowserRuntimeMode();
  if (runtimeMode.mode === 'queue') {
    console.log(`[${agent.id}] worker online queue=${BROWSER_RUNTIME_QUEUE_NAME}`);
    return;
  }

  console.log(
    `[${agent.id}] worker online in degraded mode (in-memory execution, no queue). reason=${runtimeMode.reason}`
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
