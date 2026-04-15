export type TaskToolkit = 'asana' | 'clickup';

export interface TaskActionPlan {
  actionType: 'create_task';
  toolkitSlug: TaskToolkit;
  toolSlug: string;
  estimatedCost: number;
  payload: Record<string, unknown>;
}

export interface TeamNotifyActionPlan {
  actionType: 'send_team_notification';
  toolkitSlug: 'slack' | 'microsoft_teams';
  toolSlug: string;
  estimatedCost: number;
  payload: Record<string, unknown>;
}

export function createTaskAction(input: {
  toolkit: TaskToolkit;
  title: string;
  description: string;
  assignee?: string;
}): TaskActionPlan {
  return {
    actionType: 'create_task',
    toolkitSlug: input.toolkit,
    toolSlug: input.toolkit === 'asana' ? 'ASANA_CREATE_TASK' : 'CLICKUP_CREATE_TASK',
    estimatedCost: 22,
    payload: {
      title: input.title,
      description: input.description,
      assignee: input.assignee
    }
  };
}

export function createTeamNotificationAction(input: {
  toolkit: 'slack' | 'microsoft_teams';
  message: string;
}): TeamNotifyActionPlan {
  return {
    actionType: 'send_team_notification',
    toolkitSlug: input.toolkit,
    toolSlug:
      input.toolkit === 'slack'
        ? 'SLACK_SEND_MESSAGE'
        : 'MICROSOFTTEAMS_SEND_MESSAGE',
    estimatedCost: 10,
    payload: {
      message: input.message
    }
  };
}
