import { buildAgent } from './agent';
import { getOversightState } from './service';

function main(): void {
  const agent = buildAgent();
  const state = getOversightState();
  console.log(`[${agent.id}] ready at autonomy level ${agent.autonomyLevel}`);
  console.log(`[${agent.id}] emergency stop: ${state.emergencyStop}`);
}

main();