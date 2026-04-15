import {
  createOpportunities,
  advancePipeline,
  closeDeals,
  forecastRevenue,
  runSalesCycle,
  runSalesCycleReal
} from './service';
import type { LeadResponse } from '../../outreach-communication/src/service';

export const salesExecutionController = {
  createOpportunities,
  advancePipeline,
  closeDeals,
  forecastRevenue,
  runSalesCycle,
  runSalesCycleReal
};

export async function runSalesExecutionReal(input: {
  tenantId: string;
  workspaceId: string;
  objectiveId?: string;
  responses: LeadResponse[];
  baseDealValue: number;
  maxActionsPerRun?: number;
  connectedAccountByToolkit?: Record<string, string>;
}) {
  return runSalesCycleReal({
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    objectiveId: input.objectiveId,
    responses: input.responses,
    baseDealValue: input.baseDealValue,
    maxActionsPerRun: input.maxActionsPerRun,
    connectedAccountByToolkit: input.connectedAccountByToolkit
  });
}
