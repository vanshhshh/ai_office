import { buildAgent } from './agent';

function main(): void {
  const agent = buildAgent();
  console.log(`[${agent.id}] ready at autonomy level ${agent.autonomyLevel}`);
}

main();