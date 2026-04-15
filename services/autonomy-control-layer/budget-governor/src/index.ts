import { buildAgent } from './agent';
import { createBudgetPostgresPersistenceAdapter } from './persistence';
import { listBudgetStates, setBudgetPersistenceAdapter } from './service';
import { getSharedSqlClient } from '../../../../packages/persistence-backplane/src/sql-client';
import { validateProductionStartup } from '../../../../packages/persistence-backplane/src/runtime-health';

async function main(): Promise<void> {
  await validateProductionStartup();
  setBudgetPersistenceAdapter(createBudgetPostgresPersistenceAdapter(getSharedSqlClient()));
  const agent = buildAgent();
  console.log(`[${agent.id}] ready at autonomy level ${agent.autonomyLevel}`);
  console.log(`[${agent.id}] configured budgets: ${listBudgetStates().length}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
