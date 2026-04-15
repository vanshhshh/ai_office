import {
  HashChainAuditArchive,
  type ImmutableAuditRecord,
  type WormArchiveWriter
} from './immutable-archive';

export interface AuditScope {
  tenantId: string;
  workspaceId: string;
  agentId: string;
}

export interface AuditEvent {
  id: string;
  tenantId: string;
  workspaceId: string;
  agentId: string;
  objectiveId: string;
  engineId: string;
  action: string;
  status: 'success' | 'warning' | 'failure';
  riskImpact: number;
  timestamp: string;
}

export interface RiskAssessment {
  objectiveId: string;
  tenantId: string;
  workspaceId: string;
  totalRisk: number;
  status: 'acceptable' | 'elevated' | 'critical';
  requiresEscalation: boolean;
}

export interface AuditPersistenceAdapter {
  appendAuditEvent(event: AuditEvent): Promise<void> | void;
  appendImmutableRecord(record: ImmutableAuditRecord): Promise<void> | void;
}

const auditEvents: AuditEvent[] = [];
const immutableArchive = new HashChainAuditArchive();
let auditPersistenceAdapter: AuditPersistenceAdapter | undefined;
const DEFAULT_SCOPE = {
  tenantId: 'public',
  workspaceId: 'default'
};

function strictRuntime(): boolean {
  return process.env.AI_OFFICE_ENFORCE_REAL_MODE === 'true';
}

function normalizeScope(scope?: Partial<AuditScope>): AuditScope {
  if (strictRuntime() && (!scope?.tenantId || !scope?.workspaceId)) {
    throw new Error('Audit scope requires tenantId and workspaceId in production runtime');
  }

  return {
    tenantId: scope?.tenantId ?? DEFAULT_SCOPE.tenantId,
    workspaceId: scope?.workspaceId ?? DEFAULT_SCOPE.workspaceId,
    agentId: scope?.agentId ?? 'unassigned-agent'
  };
}

function scopeMatches(
  event: { tenantId: string; workspaceId: string; agentId: string },
  scope?: Partial<AuditScope>
): boolean {
  if (!scope) {
    return true;
  }

  if (scope.tenantId && event.tenantId !== scope.tenantId) {
    return false;
  }

  if (scope.workspaceId && event.workspaceId !== scope.workspaceId) {
    return false;
  }

  if (scope.agentId && event.agentId !== scope.agentId) {
    return false;
  }

  return true;
}

function nowIso(): string {
  return new Date().toISOString();
}

export function setAuditPersistenceAdapter(adapter?: AuditPersistenceAdapter): void {
  auditPersistenceAdapter = adapter;
}

export function configureImmutableAuditArchive(
  writer?: WormArchiveWriter,
  retentionDays = 3650
): void {
  immutableArchive.configureWriter(writer, retentionDays);
}

export async function recordAuditEvent(input: {
  objectiveId: string;
  engineId: string;
  tenantId?: string;
  workspaceId?: string;
  agentId?: string;
  action: string;
  status: AuditEvent['status'];
  riskImpact: number;
}): Promise<AuditEvent> {
  const scope = normalizeScope({
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    agentId: input.agentId ?? input.engineId
  });
  const event: AuditEvent = {
    id: `audit-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
    tenantId: scope.tenantId,
    workspaceId: scope.workspaceId,
    agentId: scope.agentId,
    objectiveId: input.objectiveId,
    engineId: input.engineId,
    action: input.action,
    status: input.status,
    riskImpact: input.riskImpact,
    timestamp: nowIso()
  };

  auditEvents.push(event);
  if (!auditPersistenceAdapter && strictRuntime()) {
    throw new Error('Audit persistence adapter is required in production runtime');
  }
  if (auditPersistenceAdapter) {
    await auditPersistenceAdapter.appendAuditEvent(event);
  }

  const immutableRecord = await immutableArchive.append(event);
  if (auditPersistenceAdapter) {
    await auditPersistenceAdapter.appendImmutableRecord(immutableRecord);
  }

  return event;
}

export function listAuditEvents(objectiveId?: string, scope?: Partial<AuditScope>): AuditEvent[] {
  return auditEvents.filter((event) => {
    if (objectiveId && event.objectiveId !== objectiveId) {
      return false;
    }

    return scopeMatches(event, scope);
  });
}

export function assessObjectiveRisk(objectiveId: string, scope?: Partial<AuditScope>): RiskAssessment {
  const events = listAuditEvents(objectiveId, scope);
  const failurePenalty = events.filter((event) => event.status === 'failure').length * 20;
  const warningPenalty = events.filter((event) => event.status === 'warning').length * 8;
  const baseRisk = events.reduce((sum, event) => sum + event.riskImpact, 0);
  const totalRisk = baseRisk + failurePenalty + warningPenalty;
  const normalizedScope = normalizeScope(scope);

  if (totalRisk >= 95) {
    return {
      objectiveId,
      tenantId: normalizedScope.tenantId,
      workspaceId: normalizedScope.workspaceId,
      totalRisk,
      status: 'critical',
      requiresEscalation: true
    };
  }

  if (totalRisk >= 50) {
    return {
      objectiveId,
      tenantId: normalizedScope.tenantId,
      workspaceId: normalizedScope.workspaceId,
      totalRisk,
      status: 'elevated',
      requiresEscalation: true
    };
  }

  return {
    objectiveId,
    tenantId: normalizedScope.tenantId,
    workspaceId: normalizedScope.workspaceId,
    totalRisk,
    status: 'acceptable',
    requiresEscalation: false
  };
}

export function listImmutableAuditRecords(scope?: Partial<AuditScope>): ImmutableAuditRecord[] {
  return immutableArchive.list(scope);
}

export function verifyImmutableAuditChain(scope?: Partial<AuditScope>): boolean {
  return immutableArchive.verify(scope);
}
