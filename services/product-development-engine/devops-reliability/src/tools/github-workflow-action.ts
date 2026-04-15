export interface GitHubWorkflowDispatchAction {
  actionType: 'dispatch_workflow';
  toolkitSlug: 'github';
  toolSlug: 'GITHUB_ACTIONS_TRIGGER_WORKFLOW';
  estimatedCost: number;
  payload: Record<string, unknown>;
}

export function createGitHubWorkflowDispatchAction(input: {
  repository: string;
  workflowId: string;
  ref: string;
  inputs?: Record<string, string>;
}): GitHubWorkflowDispatchAction {
  return {
    actionType: 'dispatch_workflow',
    toolkitSlug: 'github',
    toolSlug: 'GITHUB_ACTIONS_TRIGGER_WORKFLOW',
    estimatedCost: 48,
    payload: {
      repository: input.repository,
      workflowId: input.workflowId,
      ref: input.ref,
      inputs: input.inputs ?? {}
    }
  };
}
