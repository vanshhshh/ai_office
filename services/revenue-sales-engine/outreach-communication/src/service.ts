import { executeToolForTenant } from '../../../../packages/composio-integration/src';
import {
  checkBudget,
  commitSpend,
  configureBudget,
  getBudgetState
} from '../../../autonomy-control-layer/budget-governor/src/service';
import { recordAuditEvent } from '../../../governance-risk-engine/audit-risk-intelligence/src/service';

export type OutreachChannel = 'email' | 'linkedin' | 'whatsapp' | 'sms';

export interface OutreachLead {
  leadId: string;
  email: string;
  score: number;
  company: string;
  role: string;
}

export interface SequenceStep {
  stepNumber: number;
  channel: OutreachChannel;
  message: string;
  delayHours: number;
}

export interface LeadSequence {
  leadId: string;
  steps: SequenceStep[];
}

export interface SequencePlan {
  sequences: LeadSequence[];
  totalSteps: number;
}

export interface LeadResponse {
  leadId: string;
  opened: boolean;
  replied: boolean;
  meetingBooked: boolean;
  channel: OutreachChannel;
}

export interface OutreachExecutionResult {
  responses: LeadResponse[];
  totals: {
    contacted: number;
    opened: number;
    replied: number;
    meetingsBooked: number;
  };
}

export interface OutreachDispatchAction {
  leadId: string;
  channel: OutreachChannel;
  toolSlug: string;
  successful: boolean;
  reason: string;
  cost: number;
}

export interface OutreachDispatchResult {
  actions: OutreachDispatchAction[];
  attempted: number;
  successful: number;
  failed: number;
  totalSpend: number;
}

function deterministicFloat(seed: string): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }

  return (hash % 1000) / 1000;
}

function channelTemplate(channel: OutreachChannel): { subject: string; body: string } {
  switch (channel) {
    case 'email':
      return {
        subject: 'Quick idea to improve your pipeline',
        body: 'We mapped your growth funnel and identified a high-impact conversion gap.'
      };
    case 'linkedin':
      return {
        subject: 'Connection follow-up',
        body: 'Sharing a concise strategy that can improve lead-to-meeting conversion.'
      };
    case 'whatsapp':
      return {
        subject: 'Short follow-up',
        body: 'Can I send a 3-point optimization brief for your current campaign?' 
      };
    case 'sms':
      return {
        subject: 'Pipeline brief',
        body: 'I can share one quick fix that can improve conversion this week.'
      };
  }
}

const CHANNEL_TOOLKIT: Record<OutreachChannel, string> = {
  email: 'gmail',
  linkedin: 'linkedin',
  whatsapp: 'whatsapp_business',
  sms: 'slack'
};

const CHANNEL_TOOL_SLUG: Record<OutreachChannel, string> = {
  email: 'GMAIL_SEND_EMAIL',
  linkedin: 'LINKEDIN_CREATE_POST',
  whatsapp: 'WHATSAPP_SEND_MESSAGE',
  sms: 'SLACK_SEND_MESSAGE'
};

const CHANNEL_ACTION_COST: Record<OutreachChannel, number> = {
  email: 35,
  linkedin: 55,
  whatsapp: 25,
  sms: 15
};

export function buildOutreachSequence(input: {
  leads: OutreachLead[];
  channels: OutreachChannel[];
  maxTouches: number;
}): SequencePlan {
  const sanitizedTouches = Math.max(1, input.maxTouches);

  const sequences = input.leads.map((lead) => {
    const steps: SequenceStep[] = [];

    for (let stepIndex = 0; stepIndex < sanitizedTouches; stepIndex += 1) {
      const channel = input.channels[stepIndex % input.channels.length];
      const template = channelTemplate(channel);
      steps.push({
        stepNumber: stepIndex + 1,
        channel,
        message: `${template.subject}: ${template.body}`,
        delayHours: stepIndex === 0 ? 0 : 24 * stepIndex
      });
    }

    return {
      leadId: lead.leadId,
      steps
    };
  });

  return {
    sequences,
    totalSteps: sequences.reduce((sum, sequence) => sum + sequence.steps.length, 0)
  };
}

export function estimateOutreachCost(plan: SequencePlan): number {
  const costPerStep = 12;
  return plan.totalSteps * costPerStep;
}

export function executeOutreachSequence(
  leads: OutreachLead[],
  plan: SequencePlan
): OutreachExecutionResult {
  const responses: LeadResponse[] = [];

  for (const sequence of plan.sequences) {
    const lead = leads.find((item) => item.leadId === sequence.leadId);
    if (!lead) {
      continue;
    }

    const firstChannel = sequence.steps[0]?.channel ?? 'email';
    const baseOpenRate = 0.25 + Math.min(0.5, lead.score / 200);
    const baseReplyRate = 0.08 + Math.min(0.32, lead.score / 350);
    const baseMeetingRate = 0.03 + Math.min(0.2, lead.score / 500);

    const openRoll = deterministicFloat(`${lead.leadId}:open`);
    const replyRoll = deterministicFloat(`${lead.leadId}:reply`);
    const meetingRoll = deterministicFloat(`${lead.leadId}:meeting`);

    const opened = openRoll <= baseOpenRate;
    const replied = opened && replyRoll <= baseReplyRate;
    const meetingBooked = replied && meetingRoll <= baseMeetingRate;

    responses.push({
      leadId: lead.leadId,
      opened,
      replied,
      meetingBooked,
      channel: firstChannel
    });
  }

  return {
    responses,
    totals: {
      contacted: responses.length,
      opened: responses.filter((response) => response.opened).length,
      replied: responses.filter((response) => response.replied).length,
      meetingsBooked: responses.filter((response) => response.meetingBooked).length
    }
  };
}

export async function dispatchOutreachSequenceReal(input: {
  tenantId: string;
  workspaceId: string;
  objectiveId?: string;
  leads: OutreachLead[];
  plan: SequencePlan;
  maxActionsPerRun?: number;
  connectedAccountByToolkit?: Record<string, string>;
}): Promise<OutreachDispatchResult> {
  const actions: OutreachDispatchAction[] = [];
  const scope = {
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    agentId: 'outreach-communication'
  };
  const engineId = 'outreach-communication';
  const maxActions = Math.max(1, input.maxActionsPerRun ?? 150);

  if (!getBudgetState(engineId, scope)) {
    configureBudget({
      engineId,
      tenantId: input.tenantId,
      workspaceId: input.workspaceId,
      agentId: 'outreach-communication',
      monthlyCeiling: 250_000,
      currency: 'INR'
    });
  }

  let executed = 0;
  for (const sequence of input.plan.sequences) {
    if (executed >= maxActions) {
      break;
    }

    const lead = input.leads.find((item) => item.leadId === sequence.leadId);
    if (!lead) {
      continue;
    }

    for (const step of sequence.steps) {
      if (executed >= maxActions) {
        break;
      }

      const channel = step.channel;
      const cost = CHANNEL_ACTION_COST[channel];
      const budgetDecision = checkBudget(engineId, cost, scope);
      if (!budgetDecision.allowed) {
        actions.push({
          leadId: lead.leadId,
          channel,
          toolSlug: CHANNEL_TOOL_SLUG[channel],
          successful: false,
          reason: budgetDecision.reason,
          cost: 0
        });
        await recordAuditEvent({
          objectiveId: input.objectiveId ?? 'outreach-real-dispatch',
          engineId,
          tenantId: input.tenantId,
          workspaceId: input.workspaceId,
          agentId: engineId,
          action: `budget_block_${channel}`,
          status: 'warning',
          riskImpact: 16
        });
        continue;
      }

      const toolkit = CHANNEL_TOOLKIT[channel];
      const toolSlug = CHANNEL_TOOL_SLUG[channel];
      const payload =
        channel === 'email'
          ? {
              to: lead.email,
              subject: `Quick idea for ${lead.company}`,
              body: step.message
            }
          : {
              leadId: lead.leadId,
              company: lead.company,
              role: lead.role,
              message: step.message
            };

      const execution = await executeToolForTenant({
        tenantId: input.tenantId,
        workspaceId: input.workspaceId,
        toolSlug,
        arguments: payload,
        connectedAccountId: input.connectedAccountByToolkit?.[toolkit],
      actionType: `tool_${toolSlug.toLowerCase()}`,
      toolkitSlug: toolkit,
      objectiveId: input.objectiveId,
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
          amount: cost,
          objectiveId: input.objectiveId,
          note: `Outreach action ${toolSlug}`
        });
      }

      actions.push({
        leadId: lead.leadId,
        channel,
        toolSlug,
        successful: execution.successful,
        reason: execution.successful ? 'Tool action completed' : execution.error ?? 'Tool action failed',
        cost: execution.successful ? cost : 0
      });

      await recordAuditEvent({
        objectiveId: input.objectiveId ?? 'outreach-real-dispatch',
        engineId,
        tenantId: input.tenantId,
        workspaceId: input.workspaceId,
        agentId: engineId,
        action: `dispatch_${channel}`,
        status: execution.successful ? 'success' : 'failure',
        riskImpact: execution.successful ? 4 : 24
      });

      executed += 1;
    }
  }

  const successful = actions.filter((action) => action.successful).length;
  const failed = actions.length - successful;
  const totalSpend = actions.reduce((sum, action) => sum + action.cost, 0);

  return {
    actions,
    attempted: actions.length,
    successful,
    failed,
    totalSpend
  };
}
