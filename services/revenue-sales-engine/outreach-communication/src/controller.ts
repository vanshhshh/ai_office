import {
  buildOutreachSequence,
  dispatchOutreachSequenceReal,
  estimateOutreachCost,
  executeOutreachSequence,
  type OutreachLead,
  type OutreachChannel
} from './service';

export const outreachController = {
  buildOutreachSequence,
  estimateOutreachCost,
  executeOutreachSequence,
  dispatchOutreachSequenceReal
};

export function runOutreachPipeline(input: {
  leads: OutreachLead[];
  channels: OutreachChannel[];
  maxTouches: number;
}) {
  const plan = buildOutreachSequence({
    leads: input.leads,
    channels: input.channels,
    maxTouches: input.maxTouches
  });

  const estimatedCost = estimateOutreachCost(plan);
  const execution = executeOutreachSequence(input.leads, plan);

  return {
    plan,
    estimatedCost,
    execution
  };
}

export async function runOutreachPipelineReal(input: {
  tenantId: string;
  workspaceId: string;
  objectiveId?: string;
  leads: OutreachLead[];
  channels: OutreachChannel[];
  maxTouches: number;
  maxActionsPerRun?: number;
  connectedAccountByToolkit?: Record<string, string>;
}) {
  const plan = buildOutreachSequence({
    leads: input.leads,
    channels: input.channels,
    maxTouches: input.maxTouches
  });
  const estimatedCost = estimateOutreachCost(plan);
  const execution = executeOutreachSequence(input.leads, plan);
  const dispatch = await dispatchOutreachSequenceReal({
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    objectiveId: input.objectiveId,
    leads: input.leads,
    plan,
    maxActionsPerRun: input.maxActionsPerRun,
    connectedAccountByToolkit: input.connectedAccountByToolkit
  });

  return {
    plan,
    estimatedCost,
    execution,
    dispatch
  };
}
