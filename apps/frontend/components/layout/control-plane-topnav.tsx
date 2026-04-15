'use client';

import { usePathname } from 'next/navigation';
import { ControlPlaneNav } from './control-plane-nav';

const NAV_ITEMS = [
  { href: '/control-plane/dashboard', label: 'Overview' },
  { href: '/control-plane/agents', label: 'Agents' },
  { href: '/control-plane/goals-kpis', label: 'Goals', short: 'Goals' },
  { href: '/marketplace', label: 'Marketplace', short: 'Market' },
  { href: '/control-plane/integrations', label: 'Connectors', short: 'Apps' },
  { href: '/control-plane/budget-controls', label: 'Budgets', short: 'Budget' },
  { href: '/control-plane/logs-audit', label: 'Audit', short: 'Audit' },
  { href: '/control-plane/billing', label: 'Billing' },
  { href: '/settings', label: 'Settings', short: 'Settings' }
];

export function ControlPlaneTopNav(): JSX.Element {
  const pathname = usePathname();

  return <ControlPlaneNav pathname={pathname} items={NAV_ITEMS} />;
}
