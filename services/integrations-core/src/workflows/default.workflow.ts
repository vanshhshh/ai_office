export interface WorkflowStep {
  step: string;
  status: 'todo' | 'running' | 'done';
}

export function defaultWorkflow(): WorkflowStep[] {
  return [
    { step: 'Discover toolkits', status: 'done' },
    { step: 'Initiate OAuth connect', status: 'running' },
    { step: 'Persist tenant integration', status: 'todo' }
  ];
}
