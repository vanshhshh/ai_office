import { buildAgent } from './agent';
import { createIntegrationsPostgresPersistenceAdapter } from './persistence';
import { listAvailableToolkits, setIntegrationsPersistenceAdapter } from './service';
import { getSharedSqlClient } from '../../../packages/persistence-backplane/src/sql-client';
import { validateProductionStartup } from '../../../packages/persistence-backplane/src/runtime-health';

async function main(): Promise<void> {
  await validateProductionStartup();
  setIntegrationsPersistenceAdapter(createIntegrationsPostgresPersistenceAdapter(getSharedSqlClient()));
  const agent = buildAgent();
  try {
    const toolkits = await listAvailableToolkits(20);
    console.log(`[${agent.id}] available toolkits discovered: ${toolkits.length}`);
  } catch (error) {
    if (process.env.INTEGRATIONS_STARTUP_STRICT === 'true') {
      throw error;
    }

    const message = error instanceof Error ? error.message : String(error);
    console.warn(
      `[${agent.id}] startup toolkit discovery failed; service will stay online and retry on demand: ${message}`
    );
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
