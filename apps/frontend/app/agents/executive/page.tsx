import { redirect } from 'next/navigation';

export default function ExecutiveAgentsRedirectPage(): never {
  redirect('/control-plane/agents/executive');
}