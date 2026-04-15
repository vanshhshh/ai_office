'use client';

import * as React from 'react';
import { MonitorCog, Moon, Sun } from 'lucide-react';
import { useTheme } from 'next-themes';
import { Button } from './ui/button';

export function ModeToggle(): JSX.Element {
  const { resolvedTheme, setTheme } = useTheme();

  const nextTheme = React.useMemo(() => {
    if (resolvedTheme === 'dark') {
      return 'light';
    }
    if (resolvedTheme === 'light') {
      return 'system';
    }

    return 'dark';
  }, [resolvedTheme]);

  const icon =
    resolvedTheme === 'dark' ? (
      <Moon className="size-4" />
    ) : resolvedTheme === 'light' ? (
      <Sun className="size-4" />
    ) : (
      <MonitorCog className="size-4" />
    );

  return (
    <Button
      variant="outline"
      size="icon"
      aria-label="Toggle theme"
      onClick={() => setTheme(nextTheme)}
      title={`Theme: ${resolvedTheme ?? 'system'}`}
    >
      {icon}
    </Button>
  );
}