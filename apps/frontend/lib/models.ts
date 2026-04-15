export type AgentState = 'idle' | 'running' | 'degraded' | 'blocked';

export type AgentGroup =
  | 'executive'
  | 'revenue'
  | 'marketing'
  | 'product'
  | 'creative'
  | 'ai-core'
  | 'operations'
  | 'industry'
  | 'governance'
  | 'infrastructure'
  | 'evolution'
  | 'autonomy';

export interface KpiMetric {
  label: string;
  value: number;
  target: number;
  unit: string;
  trend: 'up' | 'down' | 'flat';
}

export interface BudgetSnapshot {
  ceiling: number;
  spent: number;
  currency: 'INR' | 'USD';
}

export interface WorkflowStep {
  name: string;
  owner: string;
  status: 'todo' | 'running' | 'done' | 'blocked';
}

export interface AgentSummary {
  id: string;
  name: string;
  tenantId: string;
  workspaceId: string;
  group: AgentGroup;
  engine: string;
  autonomyLevel: 1 | 2 | 3 | 4;
  state: AgentState;
  kpi: KpiMetric;
  budget: BudgetSnapshot;
  workflows: WorkflowStep[];
  lastUpdated: string;
}

export interface AlertSummary {
  severity: 'info' | 'warning' | 'critical';
  message: string;
  agentId?: string;
}

export interface DashboardSummary {
  generatedAt: string;
  portfolioScore: number;
  agents: AgentSummary[];
  alerts: AlertSummary[];
  statusCounts: Record<AgentState, number>;
  groupScores: Record<AgentGroup, number>;
}

export interface AutonomyControlSummary {
  goalCompletionPct: number;
  monthlyBurnPct: number;
  oversightState: 'normal' | 'watch' | 'emergency';
  blockedAgents: string[];
  budgetAlerts: string[];
}

export type IntegrationConnectionStatus =
  | 'INITIALIZING'
  | 'INITIATED'
  | 'ACTIVE'
  | 'FAILED'
  | 'EXPIRED'
  | 'INACTIVE'
  | 'DISCONNECTED';

export interface IntegrationToolkit {
  slug: string;
  name: string;
  description?: string;
  categories: string[];
  authSchemes: string[];
}

export interface IntegrationConnection {
  tenantId: string;
  workspaceId: string;
  userId: string;
  toolkitSlug: string;
  connectionId: string;
  status: IntegrationConnectionStatus;
  scopes: string[];
  redirectUrl?: string;
  connectedAt: string;
  updatedAt: string;
}

export interface IntegrationCardState extends IntegrationToolkit {
  connected: boolean;
  status?: IntegrationConnectionStatus;
  connectionId?: string;
}

export interface IntegrationCustomApiKey {
  tenantId: string;
  workspaceId: string;
  integrationSlug: string;
  label: string;
  maskedKey: string;
  keyRef: string;
  status: 'active' | 'revoked';
  createdAt: string;
  updatedAt: string;
}

export type IntegrationHealthStatus =
  | 'healthy'
  | 'degraded'
  | 'critical'
  | 'disconnected';

export interface IntegrationOverviewItem {
  tenantId: string;
  workspaceId: string;
  toolkitSlug: string;
  toolkitName: string;
  connectionId?: string;
  connectionStatus: IntegrationConnectionStatus | 'DISCONNECTED';
  health: IntegrationHealthStatus;
  canReconnect: boolean;
  canDisconnect: boolean;
  lastActionAt?: string;
  lastActionSummary: string;
}

export interface FallbackSloSnapshot {
  tenantId: string;
  workspaceId: string;
  observedAt: string;
  fallbackRate: number;
  errorRate: number;
  actionSuccessRate: number;
  recoveryTimeMinutes: number;
  criticalConnectionUptimePct: number;
  targets: {
    fallbackRateMax: number;
    recoveryTimeMaxMinutes: number;
    criticalConnectionUptimeMinPct: number;
  };
  status: {
    fallbackRate: 'pass' | 'fail';
    recoveryTime: 'pass' | 'fail';
    criticalConnectionUptime: 'pass' | 'fail';
  };
}

export interface OnboardingSession {
  onboardingSessionId: string;
  userId: string;
  email: string;
  tenantId: string;
  workspaceId: string;
  workspaceName: string;
  connectedToolkits: string[];
  goalTitle?: string;
  budgetCeiling?: number;
  status:
    | 'account_created'
    | 'workspace_configured'
    | 'tools_connected'
    | 'goal_configured'
    | 'cycle_running'
    | 'completed';
  createdAt: string;
  updatedAt: string;
}

export type CycleEventType = 'progress' | 'agent_log' | 'fallback_alert' | 'completed';
export type CycleEventSeverity = 'info' | 'warning' | 'critical';

export interface CycleViewerEvent {
  id: string;
  cycleSessionId: string;
  tenantId: string;
  workspaceId: string;
  type: CycleEventType;
  severity: CycleEventSeverity;
  message: string;
  progressPct: number;
  agentId?: string;
  createdAt: string;
}

export interface DemoCycleStartResult {
  cycleSessionId: string;
  tenantId: string;
  workspaceId: string;
  status: 'running';
  expectedEvents?: number;
}

export interface ToolkitCriticalityOverride {
  tenantId: string;
  workspaceId: string;
  agentId: string;
  toolkitSlug: string;
  level: 'critical' | 'high' | 'medium' | 'low';
  updatedAt: string;
  updatedBy?: string;
}

export interface BillingPortalSession {
  accepted: boolean;
  provider: 'stripe' | 'disabled';
  sessionId?: string;
  url?: string;
  reason: string;
}

export interface WorkspaceUsageSnapshot {
  tenantId: string;
  workspaceId: string;
  planId: string;
  actionsExecuted: number;
  goalsCompleted: number;
  fallbackCount: number;
  connectionsActive: number;
  periodStart: string;
  periodEnd: string;
}

export interface ApiErrorShape {
  message: string;
  status?: number;
  details?: unknown;
}