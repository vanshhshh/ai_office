import {
  assessObjectiveRisk,
  configureImmutableAuditArchive,
  listAuditEvents,
  listImmutableAuditRecords,
  recordAuditEvent,
  verifyImmutableAuditChain
} from './service';

export const auditRiskController = {
  recordAuditEvent,
  listAuditEvents,
  assessObjectiveRisk,
  configureImmutableAuditArchive,
  listImmutableAuditRecords,
  verifyImmutableAuditChain
};
