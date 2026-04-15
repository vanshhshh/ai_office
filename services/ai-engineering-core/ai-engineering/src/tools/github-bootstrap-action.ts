type AiProjectType = 'bot_dev' | 'rag' | 'fine_tuning' | 'compression' | 'multimodal';

export interface GitHubAiProjectAction {
  actionType: 'bootstrap_ai_repo';
  toolkitSlug: 'github';
  toolSlug: 'GITHUB_CREATE_REPOSITORY';
  estimatedCost: number;
  payload: Record<string, unknown>;
}

export function createAiProjectRepositoryAction(input: {
  projectName: string;
  projectType: AiProjectType;
}): GitHubAiProjectAction {
  return {
    actionType: 'bootstrap_ai_repo',
    toolkitSlug: 'github',
    toolSlug: 'GITHUB_CREATE_REPOSITORY',
    estimatedCost: 95,
    payload: {
      name: input.projectName.toLowerCase().replace(/\s+/g, '-'),
      description: `Autonomous AI project bootstrap (${input.projectType})`,
      private: true,
      autoInit: true
    }
  };
}
