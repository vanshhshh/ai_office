import { redirect } from 'next/navigation';

export default function AnalyticsRedirectPage(): never {
  redirect('/control-plane/analytics');
}