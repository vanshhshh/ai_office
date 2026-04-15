'use client';

import { useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { RefreshCcw, Unplug } from 'lucide-react';
import { useIntegrationStore } from '../../store/integrationStore';
import type { IntegrationConnectionStatus } from '../../lib/models';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Input } from '../ui/input';
import { Label } from '../ui/label';

const customApiKeySchema = z.object({
  integrationSlug: z.string().min(2),
  label: z.string().min(2),
  apiKey: z.string().min(8)
});

function statusVariant(status?: IntegrationConnectionStatus): 'secondary' | 'success' | 'warning' | 'danger' {
  if (!status) {
    return 'secondary';
  }
  if (status === 'ACTIVE') {
    return 'success';
  }
  if (status === 'INITIATED') {
    return 'warning';
  }
  if (status === 'FAILED' || status === 'EXPIRED') {
    return 'danger';
  }

  return 'secondary';
}

export function IntegrationsClient({
  tenantId,
  workspaceId
}: {
  tenantId: string;
  workspaceId: string;
}): JSX.Element {
  const {
    cards,
    isLoading,
    error,
    load,
    initiateConnect,
    disconnect,
    reconnect,
    upsertCustomApiKey,
    customApiKeys,
    connections
  } = useIntegrationStore();

  const form = useForm<z.infer<typeof customApiKeySchema>>({
    resolver: zodResolver(customApiKeySchema),
    defaultValues: {
      integrationSlug: 'internal_erp',
      label: 'Internal ERP',
      apiKey: 'sk_live_...'
    }
  });

  useEffect(() => {
    void load(tenantId, workspaceId);
  }, [load, tenantId, workspaceId]);

  async function connectToolkit(toolkitSlug: string): Promise<void> {
    const initiated = await initiateConnect(toolkitSlug);
    toast.success(`Connect initiated for ${toolkitSlug}`);
    if (initiated.redirectUrl) {
      window.open(initiated.redirectUrl, '_blank', 'noopener,noreferrer');
    }
  }

  async function onSubmit(values: z.infer<typeof customApiKeySchema>): Promise<void> {
    await upsertCustomApiKey(values);
    toast.success('Custom API key saved');
  }

  const activeCount = useMemo(
    () => connections.filter((item) => item.status === 'ACTIVE').length,
    [connections]
  );

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-[2fr,1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Available Toolkits</CardTitle>
            <CardDescription>Connect, reconnect, or disconnect tenant-scoped apps.</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? <p className="text-sm text-[hsl(var(--muted-foreground))]">Loading integrations...</p> : null}
            {error ? <p className="text-sm text-amber-700">{error}</p> : null}
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {cards.map((card) => (
                <div key={card.slug} className="space-y-3 rounded-lg border border-[hsl(var(--border))] p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-medium">{card.name}</div>
                      <p className="text-xs text-[hsl(var(--muted-foreground))]">{card.slug}</p>
                    </div>
                    <Badge variant={statusVariant(card.status)}>{card.status ?? 'DISCONNECTED'}</Badge>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {!card.connected ? (
                      <Button size="sm" onClick={() => void connectToolkit(card.slug)}>Connect</Button>
                    ) : (
                      <>
                        <Button size="sm" variant="outline" onClick={() => void reconnect({ toolkitSlug: card.slug })}>
                          <RefreshCcw className="mr-1 size-3" /> Reconnect
                        </Button>
                        {card.connectionId ? (
                          <Button size="sm" variant="outline" onClick={() => void disconnect(card.connectionId as string)}>
                            <Unplug className="mr-1 size-3" /> Disconnect
                          </Button>
                        ) : null}
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Custom API Keys</CardTitle>
            <CardDescription>For non-Composio providers.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form className="space-y-3" onSubmit={form.handleSubmit(onSubmit)}>
              <div className="space-y-1">
                <Label htmlFor="integrationSlug">Integration Slug</Label>
                <Input id="integrationSlug" {...form.register('integrationSlug')} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="label">Label</Label>
                <Input id="label" {...form.register('label')} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="apiKey">API Key</Label>
                <Input id="apiKey" type="password" {...form.register('apiKey')} />
              </div>
              <Button type="submit" disabled={form.formState.isSubmitting}>Save Key</Button>
            </form>

            <div className="space-y-2 text-xs text-[hsl(var(--muted-foreground))]">
              <p>Active connections: {activeCount}</p>
              <p>Stored keys: {customApiKeys.length}</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
