import * as React from 'react';
import { cn } from '../../lib/utils';
import { CardDescription, CardTitle } from '../ui/card';
import { GlassPanelStrong } from '../ui/glass';

export function SectionCard({
  title,
  description,
  className,
  children,
  action
}: {
  title: string;
  description?: string;
  className?: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}): JSX.Element {
  return (
    <GlassPanelStrong className={cn('h-full border border-white/85', className)}>
      <div className="flex flex-row items-start justify-between gap-3 p-6 pb-0">
        <div>
          <CardTitle>{title}</CardTitle>
          {description ? <CardDescription>{description}</CardDescription> : null}
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>
      <div className="p-6">{children}</div>
    </GlassPanelStrong>
  );
}
