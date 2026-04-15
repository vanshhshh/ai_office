export interface NotionAssetLogAction {
  actionType: 'log_asset_in_notion';
  toolkitSlug: 'notion';
  toolSlug: 'NOTION_CREATE_PAGE';
  estimatedCost: number;
  payload: Record<string, unknown>;
}

export function createNotionAssetLogAction(input: {
  title: string;
  body: string;
}): NotionAssetLogAction {
  return {
    actionType: 'log_asset_in_notion',
    toolkitSlug: 'notion',
    toolSlug: 'NOTION_CREATE_PAGE',
    estimatedCost: 20,
    payload: {
      title: input.title,
      content: input.body
    }
  };
}
