export const defaultWorkflow = [
  'validate_goal',
  'check_budget_guardrails',
  'execute_actions',
  'record_metrics',
  'report_to_orchestrator'
] as const;
