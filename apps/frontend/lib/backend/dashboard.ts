import type {
  AgentGroup,
  AgentState,
  AgentSummary,
  AlertSummary,
  AutonomyControlSummary,
  DashboardSummary,
  WorkspaceUsageSnapshot
} from '../models';
import {
  groupFromDepartment,
  loadAuditEvents,
  loadWorkspaceAgents,
  loadWorkspaceBudgets,
  loadWorkspaceGoals,
  loadWorkspaceStatus
} from './api-core';
import { scopedQuery } from './db';
import type { TenantScope } from '../../../../packages/persistence-backplane/src/types';

function allGroups(): AgentGroup[] {
  return [
    'executive',
    'revenue',
    'marketing',
    'product',
    'creative',
    'ai-core',
    'operations',
    'industry',
    'governance',
    'infrastructure',
    'evolution',
    'autonomy'
  ];
}

function stateScore(state: AgentState): number {
  if (state === 'running') {
    return 88;
  }
  if (state === 'idle') {
    return 76;
  }
  if (state === 'degraded') {
    return 48;
  }
  return 35;
}

export async function buildDashboardSummary(scope: TenantScope): Promise<DashboardSummary> {
  const [agents, goals, budgets, auditEvents] = await Promise.all([
    loadWorkspaceAgents(scope),
    loadWorkspaceGoals(scope),
    loadWorkspaceBudgets(scope),
    loadAuditEvents(scope)
  ]);

  const budgetByAgent = new Map(budgets.map((item) => [item.agentId, item]));
  const goalsByAgent = goals.reduce<Map<string, typeof goals>>((acc, goal) => {
    const list = acc.get(goal.agentId) ?? [];
    list.push(goal);
    acc.set(goal.agentId, list);
    return acc;
  }, new Map());

  const mappedAgents: AgentSummary[] = agents.map((agent) => {
    const group = groupFromDepartment(agent.department);
    const agentGoals = goalsByAgent.get(agent.id) ?? [];
    const target = Math.max(
      1,
      agentGoals.reduce((sum, item) => sum + item.targetValue, 0) || 100
    );
    const value =
      agentGoals.reduce((sum, item) => sum + item.currentValue, 0) ||
      (agent.status === 'running' ? target * 0.64 : target * 0.4);
    const budget = budgetByAgent.get(agent.id);
    const ceiling = Number(budget?.monthlyCeiling ?? agent.monthlyBudget ?? 0);
    const spent = Number(budget?.spent ?? agent.spentBudget ?? 0);

    const workflows: AgentSummary['workflows'] = [
      {
        name: 'Plan',
        owner: agent.name,
        status: agent.enabled ? 'done' : 'blocked'
      },
      {
        name: 'Execute',
        owner: agent.name,
        status:
          !agent.enabled ? 'blocked' : agent.status === 'running' ? 'running' : agent.status === 'idle' ? 'todo' : 'blocked'
      },
      {
        name: 'Review',
        owner: 'audit-risk-intelligence',
        status: agent.status === 'running' ? 'todo' : 'done'
      }
    ];

    return {
      id: agent.id,
      name: agent.name,
      tenantId: scope.tenantId,
      workspaceId: scope.workspaceId,
      group,
      engine: agent.domain,
      autonomyLevel: agent.autonomyLevel,
      state: agent.status,
      kpi: {
        label: 'Goal Progress',
        value: Number(value.toFixed(2)),
        target,
        unit: 'index',
        trend: value >= target * 0.65 ? 'up' : value >= target * 0.45 ? 'flat' : 'down'
      },
      budget: {
        ceiling,
        spent,
        currency: 'USD'
      },
      workflows,
      lastUpdated: agent.lastExecutionAt ?? new Date().toISOString()
    };
  });

  const alerts: AlertSummary[] = [];
  for (const budget of budgets) {
    if (budget.spent >= budget.monthlyCeiling) {
      alerts.push({
        severity: 'critical',
        agentId: budget.agentId,
        message: `${budget.agentId} exceeded monthly budget`
      });
    } else if (budget.spent >= budget.monthlyCeiling * budget.warningThresholdPct) {
      alerts.push({
        severity: 'warning',
        agentId: budget.agentId,
        message: `${budget.agentId} is near budget threshold`
      });
    }
  }

  for (const goal of goals) {
    if (goal.status === 'at_risk') {
      alerts.push({
        severity: 'warning',
        agentId: goal.agentId,
        message: `${goal.title} is at risk`
      });
    }
  }

  for (const event of auditEvents.slice(0, 10)) {
    if (event.riskImpact >= 25) {
      alerts.push({
        severity: 'critical',
        agentId: event.agentId,
        message: `${event.action} risk impact ${event.riskImpact}`
      });
    }
  }

  if (alerts.length === 0) {
    alerts.push({
      severity: 'info',
      message: 'No active risk alerts in current window'
    });
  }

  const statusCounts: DashboardSummary['statusCounts'] = {
    idle: 0,
    running: 0,
    degraded: 0,
    blocked: 0
  };
  for (const item of mappedAgents) {
    statusCounts[item.state] += 1;
  }

  const groupScores = Object.fromEntries(
    allGroups().map((group) => [group, 0])
  ) as DashboardSummary['groupScores'];
  for (const group of allGroups()) {
    const groupAgents = mappedAgents.filter((agent) => agent.group === group);
    if (groupAgents.length === 0) {
      groupScores[group] = 0;
      continue;
    }

    const average = groupAgents.reduce((sum, agent) => {
      const kpiPct = Math.min(100, (agent.kpi.value / Math.max(agent.kpi.target, 1)) * 100);
      const budgetHealth = Math.max(
        0,
        100 - (agent.budget.spent / Math.max(agent.budget.ceiling, 1)) * 100
      );
      return sum + stateScore(agent.state) * 0.45 + kpiPct * 0.35 + budgetHealth * 0.2;
    }, 0) / groupAgents.length;
    groupScores[group] = Number(average.toFixed(2));
  }

  const portfolioScore =
    mappedAgents.length === 0
      ? 0
      : Number(
          (
            mappedAgents.reduce((sum, agent) => sum + stateScore(agent.state), 0) /
            mappedAgents.length
          ).toFixed(2)
        );

  return {
    generatedAt: new Date().toISOString(),
    portfolioScore,
    agents: mappedAgents,
    alerts,
    statusCounts,
    groupScores
  };
}

export async function buildAutonomySummary(scope: TenantScope): Promise<AutonomyControlSummary> {
  const [agents, goals, budgets] = await Promise.all([
    loadWorkspaceAgents(scope),
    loadWorkspaceGoals(scope),
    loadWorkspaceBudgets(scope)
  ]);

  const completedGoals = goals.filter((goal) => goal.status === 'completed').length;
  const goalCompletionPct =
    goals.length === 0 ? 0 : Number(((completedGoals / goals.length) * 100).toFixed(2));

  const totalBudget = budgets.reduce((sum, item) => sum + item.monthlyCeiling, 0);
  const totalSpent = budgets.reduce((sum, item) => sum + item.spent, 0);
  const monthlyBurnPct = totalBudget === 0 ? 0 : Number(((totalSpent / totalBudget) * 100).toFixed(2));

  const blockedAgents = agents
    .filter((agent) => agent.status === 'blocked' || agent.status === 'degraded')
    .map((agent) => agent.id);
  const budgetAlerts = budgets
    .filter((budget) => budget.spent >= budget.monthlyCeiling * budget.warningThresholdPct)
    .map((budget) => budget.agentId);

  let oversightState: AutonomyControlSummary['oversightState'] = 'normal';
  if (blockedAgents.length > 0 || monthlyBurnPct >= 95) {
    oversightState = 'emergency';
  } else if (budgetAlerts.length > 0 || monthlyBurnPct >= 75) {
    oversightState = 'watch';
  }

  return {
    goalCompletionPct,
    monthlyBurnPct,
    oversightState,
    blockedAgents,
    budgetAlerts
  };
}

export async function buildWorkspaceUsageSnapshot(
  scope: TenantScope
): Promise<WorkspaceUsageSnapshot> {
  const planRows = await scopedQuery<{ plan: string }>(
    scope,
    `select plan from subscriptions where tenant_id = $1 and workspace_id = $2 limit 1`,
    [scope.tenantId, scope.workspaceId]
  );
  const usageRows = await scopedQuery<{
    metric: string;
    quantity: number;
  }>(
    scope,
    `select metric, sum(quantity)::float8 as quantity
     from usage_events
     where date_trunc('month', created_at) = date_trunc('month', now())
     group by metric`
  );
  const usageByMetric = new Map(usageRows.map((row) => [row.metric, Number(row.quantity ?? 0)]));

  const goalRows = await scopedQuery<{ count: string }>(
    scope,
    `select count(*)::text as count from goals where status = 'completed'`
  );
  const connectionRows = await scopedQuery<{ count: string }>(
    scope,
    `select count(*)::text as count
     from tenant_integrations
     where status = 'ACTIVE'`
  );

  const now = new Date();
  const periodStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();
  const periodEnd = now.toISOString();

  return {
    tenantId: scope.tenantId,
    workspaceId: scope.workspaceId,
    planId: planRows[0]?.plan ?? 'pro',
    actionsExecuted: Number(usageByMetric.get('actions_executed') ?? 0),
    goalsCompleted: Number(goalRows[0]?.count ?? 0),
    fallbackCount: Number(usageByMetric.get('fallback_count') ?? 0),
    connectionsActive: Number(connectionRows[0]?.count ?? 0),
    periodStart,
    periodEnd
  };
}

export async function loadControlPlaneSnapshot(scope: TenantScope): Promise<{
  workspaceStatus: Awaited<ReturnType<typeof loadWorkspaceStatus>>;
  dashboard: DashboardSummary;
  autonomy: AutonomyControlSummary;
  goals: Awaited<ReturnType<typeof loadWorkspaceGoals>>;
  budgets: Awaited<ReturnType<typeof loadWorkspaceBudgets>>;
  agents: Awaited<ReturnType<typeof loadWorkspaceAgents>>;
  auditEvents: Awaited<ReturnType<typeof loadAuditEvents>>;
}> {
  const [workspaceStatus, dashboard, autonomy, goals, budgets, agents, auditEvents] = await Promise.all([
    loadWorkspaceStatus(scope),
    buildDashboardSummary(scope),
    buildAutonomySummary(scope),
    loadWorkspaceGoals(scope),
    loadWorkspaceBudgets(scope),
    loadWorkspaceAgents(scope),
    loadAuditEvents(scope)
  ]);

  return {
    workspaceStatus,
    dashboard,
    autonomy,
    goals,
    budgets,
    agents,
    auditEvents
  };
}

