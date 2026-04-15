import { NextRequest } from 'next/server';
import { listMarketplaceAgentCatalog } from '../../../../../lib/backend/agent-catalog';
import { errorJson, okJson } from '../../../../../lib/backend/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(_request: NextRequest): Promise<Response> {
  try {
    const items = listMarketplaceAgentCatalog();
    const grouped = items.reduce<Record<string, typeof items>>((acc, item) => {
      const key = item.department;
      if (!acc[key]) {
        acc[key] = [];
      }
      acc[key].push(item);
      return acc;
    }, {});

    return okJson({
      total: items.length,
      items,
      departments: Object.keys(grouped),
      grouped
    });
  } catch (error) {
    return errorJson(error);
  }
}

