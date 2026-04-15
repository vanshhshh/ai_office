import { buildAgent } from './agent';
import { createAuditPostgresPersistenceAdapter } from './persistence';
import { setAuditPersistenceAdapter } from './service';
import { getSharedSqlClient } from '../../../../packages/persistence-backplane/src/sql-client';
import { validateProductionStartup } from '../../../../packages/persistence-backplane/src/runtime-health';

async function main(): Promise<void> {
  await validateProductionStartup();
  setAuditPersistenceAdapter(createAuditPostgresPersistenceAdapter(getSharedSqlClient()));
  const agent = buildAgent();
  console.log(`[${agent.id}] ready at autonomy level ${agent.autonomyLevel}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
