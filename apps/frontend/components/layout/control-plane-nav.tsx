import Link from 'next/link';
import { cn } from '../../lib/utils';

export interface NavItem {
  href: string;
  label: string;
  short?: string;
}

export function ControlPlaneNav({
  pathname,
  items
}: {
  pathname: string;
  items: NavItem[];
}): JSX.Element {
  return (
    <nav aria-label="Control plane navigation" className="overflow-x-auto">
      <ul className="flex min-w-max items-center gap-2 py-2">
        {items.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                className={cn(
                  'inline-flex rounded-full border px-3 py-1.5 text-sm font-semibold transition-all duration-200',
                  active
                    ? 'border-[hsl(var(--primary))/0.32] bg-[linear-gradient(135deg,hsl(var(--primary))/0.2,hsl(var(--accent))/0.16)] text-[hsl(var(--primary))] shadow-[0_10px_20px_rgba(14,165,233,0.15)]'
                    : 'border-[hsl(var(--border))/0.95] bg-white/70 text-[hsl(var(--muted-foreground))] hover:-translate-y-0.5 hover:bg-white hover:text-[hsl(var(--foreground))]'
                )}
              >
                <span className="hidden md:inline">{item.label}</span>
                <span className="md:hidden">{item.short ?? item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
