import {
  executeSopWorkflowReal,
  getSopTemplate,
  listSopTemplates,
  registerSopTemplate,
  runSopWorkflow,
  workflowHealth
} from './service';

export const businessOperationsController = {
  registerSopTemplate,
  getSopTemplate,
  listSopTemplates,
  runSopWorkflow,
  workflowHealth,
  executeSopWorkflowReal
};
