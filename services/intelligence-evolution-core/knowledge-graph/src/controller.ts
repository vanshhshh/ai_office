import {
  getObjectiveTimeline,
  linkEntities,
  listDecisionRecords,
  recordDecision,
  recordOutcome
} from './service';

export const knowledgeGraphController = {
  recordDecision,
  recordOutcome,
  linkEntities,
  getObjectiveTimeline,
  listDecisionRecords
};