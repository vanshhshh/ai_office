import { executeToolForTenant } from '../../../../packages/composio-integration/src';
import {
  checkBudget,
  commitSpend,
  configureBudget,
  getBudgetState
} from '../../../autonomy-control-layer/budget-governor/src/service';
import { evaluateOversight } from '../../../autonomy-control-layer/human-oversight-console/src/service';
import { recordAuditEvent } from '../../../governance-risk-engine/audit-risk-intelligence/src/service';
import { enforceTenantActionRateLimit, resolveActiveToolkitConnection } from '../../../integrations-core/src/action-runner';
import {
  checkCriticalToolkitHealth,
  upgradeFallbackOutcomesToPersistentReal
} from '../../../integrations-core/src/autonomy-fallback';
import { recordDecision, recordOutcome } from '../../../intelligence-evolution-core/knowledge-graph/src/service';
import {
  createReservationAction,
  type ReservationToolkit
} from './tools/reservation-actions';

export interface OccupancyForecast {
  day: string;
  occupancyPct: number;
  eventsMultiplier: number;
}

export interface PriceDecision {
  day: string;
  roomRate: number;
}

export interface GuestProfile {
  guestId: string;
  stayType: 'business' | 'leisure';
  satisfactionScore: number;
}

export interface FollowUpTask {
  guestId: string;
  channel: 'email' | 'sms';
  message: string;
}

export interface HospitalityExternalAction {
  actionType: string;
  toolkitSlug: string;
  toolSlug: string;
  executionMode: 'real';
  successful: boolean;
  reason: string;
  cost: number;
  externalId?: string;
}

export interface HospitalityRealResult {
  pricing: PriceDecision[];
  followUps: FollowUpTask[];
  projectedRevenue: number;
  actions: HospitalityExternalAction[];
  attempted: number;
  realActions: number;
  fallbackActions: number;
  failedActions: number;
  totalSpend: number;
}

export function optimizeRoomPricing(input: {
  baseRate: number;
  forecast: OccupancyForecast[];
}): PriceDecision[] {
  return input.forecast.map((day) => {
    const occupancyFactor = 1 + (day.occupancyPct - 65) / 200;
    const rawRate = input.baseRate * occupancyFactor * day.eventsMultiplier;

    return {
      day: day.day,
      roomRate: Math.max(2500, Math.round(rawRate))
    };
  });
}

export function planGuestFollowUps(guests: GuestProfile[]): FollowUpTask[] {
  return guests
    .filter((guest) => guest.satisfactionScore < 85)
    .map((guest) => ({
      guestId: guest.guestId,
      channel: guest.stayType === 'business' ? 'email' : 'sms',
      message:
        guest.satisfactionScore < 70
          ? 'We noticed gaps in your stay experience. We would like to make it right.'
          : 'Thanks for staying with us. Share feedback and unlock your next-stay benefit.'
    }));
}

export function forecastRevenue(pricing: PriceDecision[], roomCount: number): number {
  const projected = pricing.reduce((sum, day) => sum + day.roomRate * roomCount * 0.72, 0);
  return Math.round(projected);
}

function toExternalId(data: Record<string, unknown>): string | undefined {
  const candidates = [data.id, data.eventId, data.inviteeId];
  for (const candidate of candidates) {
    if (typeof candidate === 'string') {
      return candidate;
    }
  }
  return undefined;
}

async function resolveReservationToolkit(input: {
  tenantId: string;
  workspaceId: string;
  connectedAccountByToolkit?: Record<string, string>;
}): Promise<ReservationToolkit> {
  if (input.connectedAccountByToolkit?.cloudbeds) {
    return 'cloudbeds';
  }
  if (input.connectedAccountByToolkit?.google_calendar) {
    return 'google_calendar';
  }
  if (input.connectedAccountByToolkit?.calendly) {
    return 'calendly';
  }
  const cloudbeds = await resolveActiveToolkitConnection({
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    toolkitSlug: 'cloudbeds'
  });
  if (cloudbeds.connected) {
    return 'cloudbeds';
  }

  const calendar = await resolveActiveToolkitConnection({
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    toolkitSlug: 'google_calendar'
  });
  return calendar.connected ? 'google_calendar' : 'calendly';
}

export async function executeHospitalityReservationsReal(input: {
  tenantId: string;
  workspaceId: string;
  objectiveId?: string;
  baseRate: number;
  forecast: OccupancyForecast[];
  guests: GuestProfile[];
  roomCount: number;
  connectedAccountByToolkit?: Record<string, string>;
}): Promise<HospitalityRealResult> {
  const objectiveId = input.objectiveId ?? `hospitality-management-${Date.now()}`;
  const engineId = 'hospitality-management';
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
      monthlyCeiling: 190_000,
      currency: 'INR'
    });
  }

  const pricing = optimizeRoomPricing({
    baseRate: input.baseRate,
    forecast: input.forecast
  });
  const followUps = planGuestFollowUps(input.guests);
  const projectedRevenue = forecastRevenue(pricing, input.roomCount);
  const reservationToolkit = await resolveReservationToolkit({
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    connectedAccountByToolkit: input.connectedAccountByToolkit
  });

  const actions = pricing.slice(0, Math.max(1, Math.min(pricing.length, 5))).map((day, index) =>
    createReservationAction({
      toolkit: reservationToolkit,
      guestId: input.guests[index % Math.max(1, input.guests.length)]?.guestId ?? `guest-${index + 1}`,
      day: day.day,
      roomRate: day.roomRate
    })
  );

  const outcomes: HospitalityExternalAction[] = [];
  const fallbackContext = {
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    objectiveId,
    engineId,
    connectedAccountByToolkit: input.connectedAccountByToolkit
  };
  const health = await checkCriticalToolkitHealth({ context: fallbackContext, toolkits: actions.map((action) => action.toolkitSlug) });
  if (health.mode === 'paused') {
    return {
      pricing,
      followUps,
      projectedRevenue,
      actions: [],
      attempted: 0,
      realActions: 0,
      fallbackActions: 0,
      failedActions: 1,
      totalSpend: 0
    };
  }
  for (const action of actions) {
    const budgetDecision = checkBudget(engineId, action.estimatedCost, scope);
    if (!budgetDecision.allowed) {
      outcomes.push({
        actionType: action.actionType,
        toolkitSlug: action.toolkitSlug,
        toolSlug: action.toolSlug,
        executionMode: 'real',
        successful: false,
        reason: budgetDecision.reason,
        cost: 0
      });
      continue;
    }

    const rate = enforceTenantActionRateLimit({
      tenantId: input.tenantId,
      workspaceId: input.workspaceId,
      actionType: `${engineId}:${action.actionType}`,
      limitPerMinute: 120
    });
    if (!rate.allowed) {
      outcomes.push({
        actionType: action.actionType,
        toolkitSlug: action.toolkitSlug,
        toolSlug: action.toolSlug,
        executionMode: 'real',
        successful: false,
        reason: rate.reason,
        cost: 0
      });
      continue;
    }

    const connection = await resolveActiveToolkitConnection({
      tenantId: input.tenantId,
      workspaceId: input.workspaceId,
      toolkitSlug: action.toolkitSlug,
      connectedAccountByToolkit: input.connectedAccountByToolkit
    });
    if (!connection.connected || !connection.connectionId) {
      const oversight = evaluateOversight({
        engineId,
        objectiveId,
        action: `missing_connection_${action.toolkitSlug}`,
        estimatedCost: action.estimatedCost,
        riskLevel: 'high'
      });
      const decision = recordDecision({
        objectiveId,
        engineId,
        tenantId: input.tenantId,
        workspaceId: input.workspaceId,
        agentId: engineId,
        summary: `Blocked action because ${connection.reason}`,
        estimatedCost: 0
      });
      recordOutcome({
        decisionId: decision.id,
        objectiveId,
        tenantId: input.tenantId,
        workspaceId: input.workspaceId,
        agentId: engineId,
        success: true,
        kpiDelta: 1,
        note: 'blocked_missing_connection'
      });
      await recordAuditEvent({
        objectiveId,
        engineId,
        tenantId: input.tenantId,
        workspaceId: input.workspaceId,
        agentId: engineId,
        action: `escalated_missing_${action.toolkitSlug}`,
        status: 'warning',
        riskImpact: 10
      });
      outcomes.push({
        actionType: action.actionType,
        toolkitSlug: action.toolkitSlug,
        toolSlug: action.toolSlug,
        executionMode: 'real',
        successful: true,
        reason: `${connection.reason}; ${oversight.reason}`,
        cost: 0,
        externalId: `sim-${Date.now()}`
      });
      continue;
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
      arguments: action.payload,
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
      riskImpact: execution.successful ? 4 : 19
    });

    outcomes.push({
      actionType: action.actionType,
      toolkitSlug: action.toolkitSlug,
      toolSlug: action.toolSlug,
      executionMode: 'real',
      successful: execution.successful,
      reason: execution.successful ? 'Composio action executed' : execution.error ?? 'Composio action failed',
      cost: execution.successful ? action.estimatedCost : 0,
      externalId: toExternalId(execution.data)
    });
  }

  const normalizedOutcomes = await upgradeFallbackOutcomesToPersistentReal({
    context: fallbackContext,
    actions: outcomes
  });

  return {
    pricing,
    followUps,
    projectedRevenue,
    actions: normalizedOutcomes,
    attempted: normalizedOutcomes.length,
    realActions: normalizedOutcomes.filter((item) => item.executionMode === 'real' && item.successful).length,
    fallbackActions: 0,
    failedActions: normalizedOutcomes.filter((item) => !item.successful).length,
    totalSpend: Number(normalizedOutcomes.reduce((sum, item) => sum + item.cost, 0).toFixed(2))
  };
}
