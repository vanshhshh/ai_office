import { redirect } from 'next/navigation';

export default function AgentsRedirectPage(): never {
  redirect('/control-plane/agents');
}