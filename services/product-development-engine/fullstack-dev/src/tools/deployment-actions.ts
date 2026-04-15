export type DeploymentToolkit = 'vercel' | 'netlify';

export interface DeploymentActionPlan {
  actionType: 'create_preview_deploy';
  toolkitSlug: DeploymentToolkit;
  toolSlug: string;
  estimatedCost: number;
  payload: Record<string, unknown>;
}

export function createPreviewDeploymentAction(input: {
  toolkit: DeploymentToolkit;
  repository: string;
  branch: string;
  commitSha: string;
}): DeploymentActionPlan {
  return {
    actionType: 'create_preview_deploy',
    toolkitSlug: input.toolkit,
    toolSlug: input.toolkit === 'vercel' ? 'VERCEL_CREATE_DEPLOYMENT' : 'NETLIFY_CREATE_DEPLOY',
    estimatedCost: 60,
    payload: {
      repository: input.repository,
      branch: input.branch,
      commitSha: input.commitSha
    }
  };
}
