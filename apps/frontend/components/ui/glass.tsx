import * as React from 'react';
import { cn } from '../../lib/utils';

export function GlassPanel({
  className,
  children
}: {
  className?: string;
  children: React.ReactNode;
}): JSX.Element {
  return <section className={cn('glass-panel reveal-up', className)}>{children}</section>;
}

export function GlassPanelStrong({
  className,
  children
}: {
  className?: string;
  children: React.ReactNode;
}): JSX.Element {
  return <section className={cn('glass-panel-strong reveal-up', className)}>{children}</section>;
}

export function GlassStat({
  label,
  value,
  className
}: {
  label: string;
  value: React.ReactNode;
  className?: string;
}): JSX.Element {
  return (
    <GlassPanel className={cn('p-4 md:p-5', className)}>
      <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[hsl(var(--muted-foreground))]">{label}</p>
      <p className="mt-2 text-[1.75rem] font-semibold tracking-[-0.02em] text-slate-900">{value}</p>
    </GlassPanel>
  );
}
