'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { ApiClient } from '../../lib/api';
import { Button } from '../ui/button';

export function BillingPortalButton({
  tenantId,
  workspaceId
}: {
  tenantId: string;
  workspaceId: string;
}): JSX.Element {
  const [loading, setLoading] = useState(false);

  async function openPortal(): Promise<void> {
    setLoading(true);
    try {
      const api = new ApiClient();
      const result = await api.post<{
        accepted: boolean;
        url?: string;
        reason: string;
      }>('/v1/billing/portal-session', {
        tenantId,
        workspaceId
      });

      if (result.url) {
        window.open(result.url, '_blank', 'noopener,noreferrer');
      } else {
        toast.message(result.reason);
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to open portal');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button onClick={() => void openPortal()} disabled={loading}>
      {loading ? 'Opening...' : 'Open Stripe Portal'}
    </Button>
  );
}