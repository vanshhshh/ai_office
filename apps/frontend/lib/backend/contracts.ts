import type { AgentDepartment, ExecutionType } from './agent-catalog';

export type WorkspaceAgentStatus = 'idle' | 'running' | 'degraded' | 'blocked';

export interface WorkspaceAgentRecord {
  id: string;
  tenantId: string;
  workspaceId: string;
  name: string;
  domain: string;
  department: AgentDepartment;
  description: string;
  autonomyLevel: 1 | 2 | 3 | 4;
  capabilities: string[];
  executionType: ExecutionType;
  enabled: boolean;
  allowedActions: string[];
  status: WorkspaceAgentStatus;
  monthlyBudget: number;
  spentBudget: number;
  burnForecast: number;
  lastExecutionAt?: string;
}

export interface WorkspaceGoalRecord {
  id: string;
  title: string;
  ownerEngineId: string;
  agentId: string;
  targetValue: number;
  currentValue: number;
  status: 'active' | 'at_risk' | 'completed' | 'paused';
  budgetLimit: number;
  updatedAt: string;
}

export interface WorkspaceBudgetRecord {
  agentId: string;
  monthlyCeiling: number;
  spent: number;
  warningThresholdPct: number;
  currency: string;
  burnForecast: number;
}

export interface AuditEventRecord {
  id: string;
  agentId: string;
  objectiveId: string;
  action: string;
  status: string;
  riskImpact: number;
  createdAt: string;
}

export interface ExecutionLogEvent {
  timestamp: string;
  type: 'state' | 'step' | 'spend' | 'completed' | 'failed';
  message: string;
  progressPct?: number;
  spendDelta?: number;
  totalSpend?: number;
}
