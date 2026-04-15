export interface NotionGuidelineAction {
  actionType: 'store_design_guideline';
  toolkitSlug: 'notion';
  toolSlug: 'NOTION_CREATE_PAGE';
  estimatedCost: number;
  payload: Record<string, unknown>;
}

export function createNotionGuidelineAction(input: {
  title: string;
  content: string;
}): NotionGuidelineAction {
  return {
    actionType: 'store_design_guideline',
    toolkitSlug: 'notion',
    toolSlug: 'NOTION_CREATE_PAGE',
    estimatedCost: 28,
    payload: {
      title: input.title,
      content: input.content
    }
  };
}
