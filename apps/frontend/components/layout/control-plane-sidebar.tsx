'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Boxes,
  BriefcaseBusiness,
  CreditCard,
  Flag,
  LayoutDashboard,
  ReceiptText,
  Settings,
  ShieldCheck,
  Wallet
} from 'lucide-react';
import { cn } from '../../lib/utils';

const NAV_ITEMS = [
  { href: '/control-plane/dashboard', label: 'Overview', icon: LayoutDashboard },
  { href: '/control-plane/agents', label: 'Agents', icon: BriefcaseBusiness },
  { href: '/control-plane/goals-kpis', label: 'Goals', icon: Flag },
  { href: '/marketplace', label: 'Marketplace', icon: Boxes },
  { href: '/control-plane/integrations', label: 'Connectors', icon: Wallet },
  { href: '/control-plane/budget-controls', label: 'Budgets', icon: ReceiptText },
  { href: '/control-plane/billing', label: 'Billing', icon: CreditCard },
  { href: '/control-plane/logs-audit', label: 'Audit', icon: ShieldCheck },
  { href: '/settings', label: 'Settings', icon: Settings }
];

export function ControlPlaneSidebar(): JSX.Element {
  const pathname = usePathname();

  return (
    <aside className="hidden w-[var(--cp-sidebar-width)] shrink-0 border-r border-white/70 bg-[linear-gradient(180deg,rgba(255,255,255,0.76),rgba(245,251,253,0.6))] backdrop-blur-xl lg:flex lg:flex-col">
      <div className="border-b border-[hsl(var(--border))/0.8] px-5 py-6">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[hsl(var(--muted-foreground))]">AI Office OS</p>
        <div className="mt-2 flex items-center gap-2">
          <span className="inline-flex h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_0_6px_rgba(16,185,129,0.14)]" aria-hidden="true" />
          <p className="text-base font-semibold text-slate-900">Command Center</p>
        </div>
      </div>
      <nav className="flex-1 space-y-1.5 px-3 py-4">
        {NAV_ITEMS.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'group relative flex items-center gap-2.5 rounded-2xl px-3 py-2.5 text-sm font-semibold transition-all duration-200',
                active
                  ? 'bg-[linear-gradient(135deg,hsl(var(--primary))/0.22,hsl(var(--accent))/0.16)] text-[hsl(var(--primary))] shadow-[0_10px_24px_rgba(14,165,233,0.18)]'
                  : 'text-[hsl(var(--muted-foreground))] hover:bg-white/82 hover:text-[hsl(var(--foreground))]'
              )}
            >
              <span
                className={cn(
                  'absolute bottom-1 left-3 top-1 w-1 rounded-full transition-opacity',
                  active ? 'bg-[hsl(var(--primary))] opacity-100' : 'opacity-0 group-hover:opacity-60'
                )}
                aria-hidden="true"
              />
              <Icon className={cn('size-4 transition-transform duration-200', active ? 'scale-110' : 'group-hover:scale-105')} />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
