import { buildAgent } from './agent';
import { listRoutePolicies } from './service';
import { validateProductionStartup } from '../../../../packages/persistence-backplane/src/runtime-health';

async function main(): Promise<void> {
  await validateProductionStartup();
  const agent = buildAgent();
  console.log(`[${agent.id}] route policies loaded: ${listRoutePolicies().length}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
