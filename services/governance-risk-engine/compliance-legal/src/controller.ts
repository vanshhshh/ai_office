import { evaluateCompliance, listPolicyRules, registerPolicyRule } from './service';

export const complianceLegalController = {
  registerPolicyRule,
  listPolicyRules,
  evaluateCompliance
};