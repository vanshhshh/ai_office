import { buildAgent } from './agent';
import { createBillingPostgresPersistenceAdapter } from './persistence';
import { listSubscriptions, setBillingPersistenceAdapter } from './service';
import { getSharedSqlClient } from '../../../../packages/persistence-backplane/src/sql-client';
import { validateProductionStartup } from '../../../../packages/persistence-backplane/src/runtime-health';

async function main(): Promise<void> {
  await validateProductionStartup();
  setBillingPersistenceAdapter(createBillingPostgresPersistenceAdapter(getSharedSqlClient()));
  const agent = buildAgent();
  console.log(`[${agent.id}] subscriptions tracked: ${listSubscriptions().length}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
