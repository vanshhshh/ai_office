import {
  blockEngine,
  evaluateOversight,
  getOversightState,
  setApprovalCostThreshold,
  setEmergencyStop,
  unblockEngine
} from './service';

export const oversightController = {
  setEmergencyStop,
  setApprovalCostThreshold,
  blockEngine,
  unblockEngine,
  evaluateOversight,
  getOversightState
};