import { executeToolForTenant } from '../../../../packages/composio-integration/src';
import {
  checkBudget,
  commitSpend,
  configureBudget,
  getBudgetState
} from '../../../autonomy-control-layer/budget-governor/src/service';
import { recordAuditEvent } from '../../../governance-risk-engine/audit-risk-intelligence/src/service';
import { enforceTenantActionRateLimit, resolveActiveToolkitConnection } from '../../../integrations-core/src/action-runner';
import {
  checkCriticalToolkitHealth,
  resolveBlockedActionWithPersistentFallback
} from '../../../integrations-core/src/autonomy-fallback';
import { recordDecision, recordOutcome } from '../../../intelligence-evolution-core/knowledge-graph/src/service';

export interface PatientRequest {
  patientId: string;
  urgency: 'low' | 'medium' | 'high';
  specialty: string;
  preferredDay: string;
}

export interface AppointmentSlot {
  slotId: string;
  specialty: string;
  day: string;
  capacity: number;
}

export interface ScheduledAppointment {
  patientId: string;
  slotId: string;
  specialty: string;
  day: string;
  followUpRequired: boolean;
}

export interface HealthcareExternalAction {
  actionType: string;
  toolkitSlug: string;
  toolSlug: string;
  executionMode: 'real';
  successful: boolean;
  reason: string;
  cost: number;
  externalId?: string;
}

export interface HealthcareOperationsRealResult {
  appointments: ScheduledAppointment[];
  followUps: {
    patientId: string;
    type: 'sms' | 'call';
    dueInHours: number;
  }[];
  preAuth: {
    total: number;
    highPriority: number;
  };
  actions: HealthcareExternalAction[];
  attempted: number;
  realActions: number;
  fallbackActions: number;
  failedActions: number;
  totalSpend: number;
}

export function scheduleAppointments(
  requests: PatientRequest[],
  slots: AppointmentSlot[]
): ScheduledAppointment[] {
  const remaining = new Map<string, number>(
    slots.map((slot) => [slot.slotId, slot.capacity])
  );

  const ordered = [...requests].sort((a, b) => {
    const weight = (urgency: PatientRequest['urgency']) =>
      urgency === 'high' ? 3 : urgency === 'medium' ? 2 : 1;
    return weight(b.urgency) - weight(a.urgency);
  });

  const output: ScheduledAppointment[] = [];

  for (const request of ordered) {
    const match = slots.find((slot) => {
      const available = remaining.get(slot.slotId) ?? 0;
      return (
        available > 0 && slot.specialty === request.specialty && slot.day === request.preferredDay
      );
    });

    if (!match) {
      continue;
    }

    remaining.set(match.slotId, (remaining.get(match.slotId) ?? 0) - 1);
    output.push({
      patientId: request.patientId,
      slotId: match.slotId,
      specialty: match.specialty,
      day: match.day,
      followUpRequired: request.urgency !== 'low'
    });
  }

  return output;
}

export function generateFollowUps(appointments: ScheduledAppointment[]): {
  patientId: string;
  type: 'sms' | 'call';
  dueInHours: number;
}[] {
  return appointments
    .filter((appointment) => appointment.followUpRequired)
    .map((appointment) => ({
      patientId: appointment.patientId,
      type: 'sms',
      dueInHours: 24
    }));
}

export function preAuthQueue(appointments: ScheduledAppointment[]): {
  total: number;
  highPriority: number;
} {
  const total = appointments.length;
  const highPriority = appointments.filter((appointment) => appointment.followUpRequired).length;

  return {
    total,
    highPriority
  };
}

function toExternalId(data: Record<string, unknown>): string | undefined {
  if (typeof data.id === 'string') {
    return data.id;
  }
  if (typeof data.eventId === 'string') {
    return data.eventId;
  }
  return undefined;
}

export async function runHealthcareOperationsReal(input: {
  tenantId: string;
  workspaceId: string;
  objectiveId?: string;
  requests: PatientRequest[];
  slots: AppointmentSlot[];
  connectedAccountByToolkit?: Record<string, string>;
}): Promise<HealthcareOperationsRealResult> {
  const objectiveId = input.objectiveId ?? `healthcare-operations-${Date.now()}`;
  const engineId = 'healthcare-operations';
  const scope = {
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    agentId: engineId
  };

  if (!getBudgetState(engineId, scope)) {
    configureBudget({
      engineId,
      tenantId: input.tenantId,
      workspaceId: input.workspaceId,
      agentId: engineId,
      monthlyCeiling: 150_000,
      currency: 'INR'
    });
  }

  const appointments = scheduleAppointments(input.requests, input.slots);
  const followUps = generateFollowUps(appointments);
  const preAuth = preAuthQueue(appointments);

  const action = {
    actionType: 'publish_healthcare_ops_checkpoint',
    toolkitSlug: 'google_calendar',
    toolSlug: 'GOOGLECALENDAR_CREATE_EVENT',
    estimatedCost: 14,
    payload: {
      title: `Healthcare ops checkpoint (${appointments.length} appointments)`,
      description: `Appointments=${appointments.length}; FollowUps=${followUps.length}; PreAuthHighPriority=${preAuth.highPriority}`,
      day: appointments[0]?.day ?? input.requests[0]?.preferredDay ?? 'next_business_day'
    }
  } as const;

  const fallbackContext = {
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    objectiveId,
    engineId,
    connectedAccountByToolkit: input.connectedAccountByToolkit
  };

  const health = await checkCriticalToolkitHealth({
    context: fallbackContext,
    toolkits: [action.toolkitSlug]
  });
  if (health.mode === 'paused') {
    return {
      appointments,
      followUps,
      preAuth,
      actions: [],
      attempted: 0,
      realActions: 0,
      fallbackActions: 0,
      failedActions: 1,
      totalSpend: 0
    };
  }

  const budgetDecision = checkBudget(engineId, action.estimatedCost, scope);
  if (!budgetDecision.allowed) {
    const fallback = await resolveBlockedActionWithPersistentFallback({
      context: fallbackContext,
      actionType: action.actionType,
      toolkitSlug: action.toolkitSlug,
      toolSlug: action.toolSlug,
      payload: action.payload as Record<string, unknown>,
      blockReason: budgetDecision.reason,
      blockCode: 'budget_block'
    });

    return {
      appointments,
      followUps,
      preAuth,
      actions: [
        {
          actionType: action.actionType,
          toolkitSlug: action.toolkitSlug,
          toolSlug: action.toolSlug,
          executionMode: fallback.executionMode,
          successful: fallback.successful,
          reason: fallback.reason,
          cost: 0,
          externalId: fallback.externalId
        }
      ],
      attempted: 1,
      realActions: fallback.successful ? 1 : 0,
      fallbackActions: 0,
      failedActions: fallback.successful ? 0 : 1,
      totalSpend: 0
    };
  }

  const rate = enforceTenantActionRateLimit({
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    actionType: `${engineId}:${action.actionType}`,
    limitPerMinute: 70
  });
  if (!rate.allowed) {
    const fallback = await resolveBlockedActionWithPersistentFallback({
      context: fallbackContext,
      actionType: action.actionType,
      toolkitSlug: action.toolkitSlug,
      toolSlug: action.toolSlug,
      payload: action.payload as Record<string, unknown>,
      blockReason: rate.reason,
      blockCode: 'policy_block'
    });

    return {
      appointments,
      followUps,
      preAuth,
      actions: [
        {
          actionType: action.actionType,
          toolkitSlug: action.toolkitSlug,
          toolSlug: action.toolSlug,
          executionMode: fallback.executionMode,
          successful: fallback.successful,
          reason: fallback.reason,
          cost: 0,
          externalId: fallback.externalId
        }
      ],
      attempted: 1,
      realActions: fallback.successful ? 1 : 0,
      fallbackActions: 0,
      failedActions: fallback.successful ? 0 : 1,
      totalSpend: 0
    };
  }

  const connection = await resolveActiveToolkitConnection({
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    toolkitSlug: action.toolkitSlug,
    connectedAccountByToolkit: input.connectedAccountByToolkit
  });
  if (!connection.connected || !connection.connectionId) {
    const fallback = await resolveBlockedActionWithPersistentFallback({
      context: fallbackContext,
      actionType: action.actionType,
      toolkitSlug: action.toolkitSlug,
      toolSlug: action.toolSlug,
      payload: action.payload as Record<string, unknown>,
      blockReason: connection.reason,
      blockCode: 'missing_connection'
    });

    return {
      appointments,
      followUps,
      preAuth,
      actions: [
        {
          actionType: action.actionType,
          toolkitSlug: action.toolkitSlug,
          toolSlug: action.toolSlug,
          executionMode: fallback.executionMode,
          successful: fallback.successful,
          reason: fallback.reason,
          cost: 0,
          externalId: fallback.externalId
        }
      ],
      attempted: 1,
      realActions: fallback.successful ? 1 : 0,
      fallbackActions: 0,
      failedActions: fallback.successful ? 0 : 1,
      totalSpend: 0
    };
  }

  const decision = recordDecision({
    objectiveId,
    engineId,
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    agentId: engineId,
    summary: `Execute ${action.actionType} via ${action.toolSlug}`,
    estimatedCost: action.estimatedCost
  });
  const execution = await executeToolForTenant({
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    toolSlug: action.toolSlug,
    arguments: action.payload as Record<string, unknown>,
    connectedAccountId: connection.connectionId,
      actionType: action.actionType,
      toolkitSlug: action.toolkitSlug,
      objectiveId,
      engineId,
      agentId: engineId,
      priority: 'high',
      executionMode: 'real',
      source: 'external_action'
  });

  if (execution.successful) {
    commitSpend({
      engineId,
      tenantId: input.tenantId,
      workspaceId: input.workspaceId,
      agentId: engineId,
      amount: action.estimatedCost,
      objectiveId,
      note: `Real action ${action.actionType}`
    });
  }

  recordOutcome({
    decisionId: decision.id,
    objectiveId,
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    agentId: engineId,
    success: execution.successful,
    kpiDelta: execution.successful ? 2 : -1,
    note: execution.successful ? 'external_action_success' : 'external_action_failure'
  });
  await recordAuditEvent({
    objectiveId,
    engineId,
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    agentId: engineId,
    action: action.actionType,
    status: execution.successful ? 'success' : 'failure',
    riskImpact: execution.successful ? 4 : 20
  });

  return {
    appointments,
    followUps,
    preAuth,
    actions: [
      {
        actionType: action.actionType,
        toolkitSlug: action.toolkitSlug,
        toolSlug: action.toolSlug,
        executionMode: 'real',
        successful: execution.successful,
        reason: execution.successful
          ? 'Composio action executed'
          : execution.error ?? 'Composio action failed',
        cost: execution.successful ? action.estimatedCost : 0,
        externalId: toExternalId(execution.data)
      }
    ],
    attempted: 1,
    realActions: execution.successful ? 1 : 0,
    fallbackActions: 0,
    failedActions: execution.successful ? 0 : 1,
    totalSpend: execution.successful ? action.estimatedCost : 0
  };
}
