export interface AccessRequest {
  actorId: string;
  role: string;
  tenantId?: string;
  workspaceId?: string;
  resource: string;
  action: 'read' | 'write' | 'delete' | 'approve';
  dataClassification: 'public' | 'internal' | 'confidential' | 'restricted';
  mfaVerified: boolean;
  deviceTrusted: boolean;
  adminOverride?: boolean;
}

export interface AccessDecision {
  allowed: boolean;
  reason: string;
  riskScore: number;
}

export interface RoleAssignment {
  tenantId: string;
  userId: string;
  roles: string[];
  updatedAt: string;
}

export interface TenantEncryptionKeyRecord {
  tenantId: string;
  keyVersion: string;
  kmsProvider: 'aws-kms' | 'gcp-kms' | 'azure-key-vault' | 'internal-hsm';
  rotatedAt: string;
}

export interface AgentPermissionScope {
  tenantId: string;
  workspaceId: string;
  agentId: string;
  allowedResources: string[];
  allowedActions: AccessRequest['action'][];
}

export interface SecurityEvent {
  eventId: string;
  actorId: string;
  type: 'auth_failure' | 'privilege_escalation' | 'data_exfil_attempt' | 'unusual_access';
  severity: 'low' | 'medium' | 'high' | 'critical';
  timestamp: string;
}

export interface IncidentAssessment {
  incidentScore: number;
  level: 'normal' | 'watch' | 'incident' | 'breach';
  requiresIsolation: boolean;
}

const roleAssignments = new Map<string, RoleAssignment>();
const tenantKeys = new Map<string, TenantEncryptionKeyRecord>();
const agentPermissionScopes = new Map<string, AgentPermissionScope>();

function roleKey(tenantId: string, userId: string): string {
  return `${tenantId}:${userId}`;
}

function agentPermissionKey(tenantId: string, workspaceId: string, agentId: string): string {
  return `${tenantId}:${workspaceId}:${agentId}`;
}

function baseRisk(classification: AccessRequest['dataClassification']): number {
  switch (classification) {
    case 'public':
      return 5;
    case 'internal':
      return 15;
    case 'confidential':
      return 35;
    case 'restricted':
      return 55;
  }
}

export function evaluateAccess(request: AccessRequest): AccessDecision {
  if (request.adminOverride) {
    return {
      allowed: true,
      reason: 'Access granted by explicit admin override',
      riskScore: 0
    };
  }

  let riskScore = baseRisk(request.dataClassification);

  if (!request.mfaVerified) {
    riskScore += 25;
  }

  if (!request.deviceTrusted) {
    riskScore += 20;
  }

  if (request.action === 'delete' || request.action === 'approve') {
    riskScore += 10;
  }

  if (request.dataClassification === 'restricted' && request.role !== 'security_admin') {
    return {
      allowed: false,
      reason: 'Restricted data access requires security_admin role',
      riskScore
    };
  }

  if (riskScore >= 65) {
    return {
      allowed: false,
      reason: 'Access blocked due to high zero-trust risk score',
      riskScore
    };
  }

  return {
    allowed: true,
    reason: 'Access granted under zero-trust policy',
    riskScore
  };
}

export function assignRoles(input: {
  tenantId: string;
  userId: string;
  roles: string[];
}): RoleAssignment {
  const assignment: RoleAssignment = {
    tenantId: input.tenantId,
    userId: input.userId,
    roles: [...new Set(input.roles)],
    updatedAt: new Date().toISOString()
  };

  roleAssignments.set(roleKey(input.tenantId, input.userId), assignment);
  return assignment;
}

export function getRoleAssignment(
  tenantId: string,
  userId: string
): RoleAssignment | undefined {
  return roleAssignments.get(roleKey(tenantId, userId));
}

export function hasRole(
  tenantId: string,
  userId: string,
  role: string
): boolean {
  return getRoleAssignment(tenantId, userId)?.roles.includes(role) ?? false;
}

export function registerTenantEncryptionKey(input: {
  tenantId: string;
  keyVersion: string;
  kmsProvider: TenantEncryptionKeyRecord['kmsProvider'];
}): TenantEncryptionKeyRecord {
  const record: TenantEncryptionKeyRecord = {
    tenantId: input.tenantId,
    keyVersion: input.keyVersion,
    kmsProvider: input.kmsProvider,
    rotatedAt: new Date().toISOString()
  };

  tenantKeys.set(input.tenantId, record);
  return record;
}

export function getTenantEncryptionKey(tenantId: string): TenantEncryptionKeyRecord | undefined {
  return tenantKeys.get(tenantId);
}

export function registerAgentPermissionScope(scope: AgentPermissionScope): AgentPermissionScope {
  agentPermissionScopes.set(
    agentPermissionKey(scope.tenantId, scope.workspaceId, scope.agentId),
    {
      ...scope,
      allowedResources: [...new Set(scope.allowedResources)],
      allowedActions: [...new Set(scope.allowedActions)]
    }
  );
  return scope;
}

export function checkAgentPermission(input: {
  tenantId: string;
  workspaceId: string;
  agentId: string;
  resource: string;
  action: AccessRequest['action'];
}): AccessDecision {
  const scope = agentPermissionScopes.get(
    agentPermissionKey(input.tenantId, input.workspaceId, input.agentId)
  );
  if (!scope) {
    return {
      allowed: false,
      reason: 'No permission scope registered for agent',
      riskScore: 75
    };
  }

  if (!scope.allowedActions.includes(input.action)) {
    return {
      allowed: false,
      reason: 'Action not allowed for agent scope',
      riskScore: 65
    };
  }

  if (!scope.allowedResources.includes(input.resource)) {
    return {
      allowed: false,
      reason: 'Resource not allowed for agent scope',
      riskScore: 60
    };
  }

  return {
    allowed: true,
    reason: 'Agent permission scope validated',
    riskScore: 20
  };
}

export function assessSecurityEvents(events: SecurityEvent[]): IncidentAssessment {
  const severityWeight: Record<SecurityEvent['severity'], number> = {
    low: 8,
    medium: 18,
    high: 35,
    critical: 55
  };

  const incidentScore = events.reduce((sum, event) => sum + severityWeight[event.severity], 0);

  if (incidentScore >= 120) {
    return {
      incidentScore,
      level: 'breach',
      requiresIsolation: true
    };
  }

  if (incidentScore >= 70) {
    return {
      incidentScore,
      level: 'incident',
      requiresIsolation: true
    };
  }

  if (incidentScore >= 30) {
    return {
      incidentScore,
      level: 'watch',
      requiresIsolation: false
    };
  }

  return {
    incidentScore,
    level: 'normal',
    requiresIsolation: false
  };
}
