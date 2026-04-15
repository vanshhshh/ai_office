import { redirect } from 'next/navigation';

export default function MarketingAgentsRedirectPage(): never {
  redirect('/control-plane/agents/marketing');
}