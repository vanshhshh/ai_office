'use client';

import { toast } from 'sonner';
import { ApiClient } from '../../lib/api';
import { Button } from '../ui/button';

const api = new ApiClient();

export function IntegrationOverviewActions({
  tenantId,
  workspaceId,
  toolkitSlug,
  connectionId,
  canReconnect,
  canDisconnect
}: {
  tenantId: string;
  workspaceId: string;
  toolkitSlug: string;
  connectionId?: string;
  canReconnect: boolean;
  canDisconnect: boolean;
}): JSX.Element {
  async function reconnect(): Promise<void> {
    try {
      const payload: Record<string, string> = {
        tenantId,
        workspaceId,
        toolkitSlug
      };
      if (connectionId) {
        payload.connectionId = connectionId;
      }
      await api.post('/v1/integrations/reconnect', {
        ...payload
      });
      toast.success(`Reconnect initiated for ${toolkitSlug}`);
      window.location.reload();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Reconnect failed');
    }
  }

  async function disconnect(): Promise<void> {
    if (!connectionId) {
      toast.error('No connection id available');
      return;
    }

    try {
      await api.delete('/v1/integrations/disconnect', {
        tenantId,
        workspaceId,
        connectionId
      });
      toast.success(`Disconnected ${toolkitSlug}`);
      window.location.reload();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Disconnect failed');
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      {canReconnect ? (
        <Button size="sm" variant="outline" onClick={() => void reconnect()}>
          Reconnect
        </Button>
      ) : null}
      {canDisconnect ? (
        <Button size="sm" variant="outline" onClick={() => void disconnect()}>
          Disconnect
        </Button>
      ) : null}
    </div>
  );
}
