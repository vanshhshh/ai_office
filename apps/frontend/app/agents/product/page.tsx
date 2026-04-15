import { redirect } from 'next/navigation';

export default function ProductAgentsRedirectPage(): never {
  redirect('/control-plane/agents/product');
}