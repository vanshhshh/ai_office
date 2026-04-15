export interface NotionBrandAuditAction {
  actionType: 'audit_brand_page';
  toolkitSlug: 'notion';
  toolSlug: 'NOTION_SEARCH_PAGES';
  estimatedCost: number;
  payload: Record<string, unknown>;
}

export function createNotionBrandAuditAction(input: {
  query: string;
}): NotionBrandAuditAction {
  return {
    actionType: 'audit_brand_page',
    toolkitSlug: 'notion',
    toolSlug: 'NOTION_SEARCH_PAGES',
    estimatedCost: 18,
    payload: {
      query: input.query
    }
  };
}
