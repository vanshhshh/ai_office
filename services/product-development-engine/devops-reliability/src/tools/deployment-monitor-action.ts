export type DeploymentMonitorToolkit = 'vercel' | 'netlify';

export interface DeploymentMonitorAction {
  actionType: 'check_deployment_health';
  toolkitSlug: DeploymentMonitorToolkit;
  toolSlug: string;
  estimatedCost: number;
  payload: Record<string, unknown>;
}

export function createDeploymentMonitorAction(input: {
  toolkit: DeploymentMonitorToolkit;
  deploymentId: string;
}): DeploymentMonitorAction {
  return {
    actionType: 'check_deployment_health',
    toolkitSlug: input.toolkit,
    toolSlug:
      input.toolkit === 'vercel'
        ? 'VERCEL_GET_DEPLOYMENT'
        : 'NETLIFY_GET_DEPLOY_STATUS',
    estimatedCost: 30,
    payload: {
      deploymentId: input.deploymentId
    }
  };
}
