export interface FigmaDesignAction {
  actionType: 'upsert_figma_file';
  toolkitSlug: 'figma';
  toolSlug: 'FIGMA_CREATE_OR_UPDATE_FILE';
  estimatedCost: number;
  payload: Record<string, unknown>;
}

export function createFigmaDesignAction(input: {
  fileName: string;
  summary: string;
  components: string[];
}): FigmaDesignAction {
  return {
    actionType: 'upsert_figma_file',
    toolkitSlug: 'figma',
    toolSlug: 'FIGMA_CREATE_OR_UPDATE_FILE',
    estimatedCost: 52,
    payload: {
      fileName: input.fileName,
      summary: input.summary,
      components: input.components
    }
  };
}
