import { redirect } from 'next/navigation';

export default function RevenueAgentsRedirectPage(): never {
  redirect('/control-plane/agents/revenue');
}