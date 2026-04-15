export type WorkTrackerToolkit = 'linear' | 'jira';

export interface WorkTrackerActionPlan {
  actionType: 'create_work_item';
  toolkitSlug: WorkTrackerToolkit;
  toolSlug: string;
  estimatedCost: number;
  payload: Record<string, unknown>;
}

export function createWorkTrackerIssueAction(input: {
  toolkit: WorkTrackerToolkit;
  title: string;
  description: string;
  labels: string[];
}): WorkTrackerActionPlan {
  return {
    actionType: 'create_work_item',
    toolkitSlug: input.toolkit,
    toolSlug: input.toolkit === 'linear' ? 'LINEAR_CREATE_ISSUE' : 'JIRA_CREATE_ISSUE',
    estimatedCost: 35,
    payload: {
      title: input.title,
      description: input.description,
      labels: input.labels
    }
  };
}
