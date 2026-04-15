import { buildAgent } from './agent';
import { createGoalPostgresPersistenceAdapter } from './persistence';
import { listGoals, setGoalPersistenceAdapter } from './service';
import { getSharedSqlClient } from '../../../../packages/persistence-backplane/src/sql-client';
import { validateProductionStartup } from '../../../../packages/persistence-backplane/src/runtime-health';

async function main(): Promise<void> {
  await validateProductionStartup();
  setGoalPersistenceAdapter(createGoalPostgresPersistenceAdapter(getSharedSqlClient()));
  const agent = buildAgent();
  console.log(`[${agent.id}] ready at autonomy level ${agent.autonomyLevel}`);
  console.log(`[${agent.id}] active goals: ${listGoals().length}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
