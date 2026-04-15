import type { Metadata } from 'next';
import { MarketplaceClient } from '../../components/marketplace/marketplace-client';

export const metadata: Metadata = {
  title: 'Agent Marketplace'
};

export default function MarketplacePage(): JSX.Element {
  return (
    <main className="control-shell space-y-4 py-6">
      <MarketplaceClient />
    </main>
  );
}
