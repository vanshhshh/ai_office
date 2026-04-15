import {
  assignRoles,
  assessSecurityEvents,
  checkAgentPermission,
  evaluateAccess,
  getTenantEncryptionKey,
  registerAgentPermissionScope,
  registerTenantEncryptionKey
} from './service';

export const securityZeroTrustController = {
  evaluateAccess,
  assessSecurityEvents,
  assignRoles,
  registerTenantEncryptionKey,
  getTenantEncryptionKey,
  registerAgentPermissionScope,
  checkAgentPermission
};
