import { buildAgent } from './agent';
import { createKnowledgeGraphPostgresPersistenceAdapter } from './persistence';
import { listDecisionRecords, setKnowledgePersistenceAdapter } from './service';
import { getSharedSqlClient } from '../../../../packages/persistence-backplane/src/sql-client';
import { validateProductionStartup } from '../../../../packages/persistence-backplane/src/runtime-health';

async function main(): Promise<void> {
  await validateProductionStartup();
  setKnowledgePersistenceAdapter(createKnowledgeGraphPostgresPersistenceAdapter(getSharedSqlClient()));
  const agent = buildAgent();
  console.log(`[${agent.id}] ready at autonomy level ${agent.autonomyLevel}`);
  console.log(`[${agent.id}] decision records: ${listDecisionRecords().length}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
