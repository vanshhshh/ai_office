'use client';

import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { ApiClient } from '../../lib/api';
import type { ToolkitCriticalityOverride } from '../../lib/models';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Select } from '../ui/select';

const overrideSchema = z.object({
  agentId: z.string().min(2),
  toolkitSlug: z.string().min(2),
  level: z.enum(['critical', 'high', 'medium', 'low']),
  updatedBy: z.string().min(2)
});

export function CriticalityOverrideForm({
  tenantId,
  workspaceId
}: {
  tenantId: string;
  workspaceId: string;
}): JSX.Element {
  const api = useMemo(() => new ApiClient(), []);
  const [overrides, setOverrides] = useState<ToolkitCriticalityOverride[]>([]);

  const form = useForm<z.infer<typeof overrideSchema>>({
    resolver: zodResolver(overrideSchema),
    defaultValues: {
      agentId: 'fullstack-dev',
      toolkitSlug: 'github',
      level: 'critical',
      updatedBy: 'workspace_admin'
    }
  });

  async function loadOverrides(agentId?: string): Promise<void> {
    const query = new URLSearchParams({ tenantId, workspaceId });
    if (agentId) {
      query.set('agentId', agentId);
    }

    const payload = await api.get<{ items: ToolkitCriticalityOverride[] }>(
      `/v1/settings/toolkit-criticality?${query.toString()}`
    );
    setOverrides(payload.items);
  }

  useEffect(() => {
    void loadOverrides();
  }, []);

  async function onSubmit(values: z.infer<typeof overrideSchema>): Promise<void> {
    await api.post('/v1/settings/toolkit-criticality/upsert', {
      tenantId,
      workspaceId,
      ...values
    });
    await loadOverrides(values.agentId);
    toast.success('Criticality override upserted');
  }

  async function remove(item: ToolkitCriticalityOverride): Promise<void> {
    await api.delete('/v1/settings/toolkit-criticality', {
      tenantId,
      workspaceId,
      agentId: item.agentId,
      toolkitSlug: item.toolkitSlug
    });
    await loadOverrides(item.agentId);
    toast.success('Override deleted');
  }

  return (
    <div className="space-y-4">
      <form className="grid gap-3 md:grid-cols-2 xl:grid-cols-5" onSubmit={form.handleSubmit(onSubmit)}>
        <div className="space-y-1">
          <Label htmlFor="agentId">Agent ID</Label>
          <Input id="agentId" {...form.register('agentId')} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="toolkitSlug">Toolkit</Label>
          <Input id="toolkitSlug" {...form.register('toolkitSlug')} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="level">Level</Label>
          <Select id="level" {...form.register('level')}>
            <option value="critical">critical</option>
            <option value="high">high</option>
            <option value="medium">medium</option>
            <option value="low">low</option>
          </Select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="updatedBy">Updated By</Label>
          <Input id="updatedBy" {...form.register('updatedBy')} />
        </div>
        <div className="flex items-end">
          <Button className="w-full" type="submit" disabled={form.formState.isSubmitting}>Upsert Override</Button>
        </div>
      </form>

      <div className="space-y-2">
        {overrides.length === 0 ? (
          <p className="text-sm text-[hsl(var(--muted-foreground))]">No overrides found for current scope.</p>
        ) : (
          overrides.map((item) => (
            <div key={`${item.agentId}-${item.toolkitSlug}`} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[hsl(var(--border))] p-3 text-sm">
              <div>
                <span className="font-medium">{item.agentId}</span> / {item.toolkitSlug}{' -> '}
                <strong>{item.level}</strong>
                <p className="text-xs text-[hsl(var(--muted-foreground))]">Updated {new Date(item.updatedAt).toLocaleString()} by {item.updatedBy ?? 'system'}</p>
              </div>
              <Button variant="outline" size="sm" onClick={() => void remove(item)}>Delete</Button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
