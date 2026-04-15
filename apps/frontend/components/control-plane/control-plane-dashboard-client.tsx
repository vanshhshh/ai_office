'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import {
  Bot,
  Brain,
  CheckCircle2,
  CircleDashed,
  Loader2,
  ShieldCheck,
  Target
} from 'lucide-react';
import { Button } from '../ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Input } from '../ui/input';
import { Badge } from '../ui/badge';
import { GlassPanel, GlassPanelStrong, GlassStat } from '../ui/glass';

interface WorkspaceStatus {
  tenantId: string;
  workspaceId: string;
  tenantName: string;
  workspaceName: string;
  planTier: string;
  autonomyMode: 'governed' | 'autonomous' | 'restricted';
  budgetState: 'healthy' | 'warning' | 'critical';
}

interface WorkspaceAgentRecord {
  id: string;
  name: string;
  department: string;
  description: string;
  autonomyLevel: 1 | 2 | 3 | 4;
  capabilities: string[];
  executionType: 'API' | 'Browser' | 'Hybrid';
  enabled: boolean;
  allowedActions: string[];
  status: 'idle' | 'running' | 'degraded' | 'blocked';
  monthlyBudget: number;
  spentBudget: number;
  burnForecast: number;
}

interface WorkspaceGoalRecord {
  id: string;
  title: string;
  agentId: string;
  targetValue: number;
  currentValue: number;
  status: 'active' | 'at_risk' | 'completed' | 'paused';
  budgetLimit: number;
  updatedAt: string;
}

interface WorkspaceBudgetRecord {
  agentId: string;
  monthlyCeiling: number;
  spent: number;
  warningThresholdPct: number;
  currency: string;
  burnForecast: number;
}

interface AuditEventRecord {
  id: string;
  agentId: string;
  action: string;
  status: string;
  riskImpact: number;
  createdAt: string;
}

interface ExecutionJobRecord {
  id: string;
  agentId: string;
  prompt: string;
  status: 'queued' | 'running' | 'completed' | 'failed';
  progressPct: number;
  spentBudget: number;
  logs: string[];
  updatedAt: string;
  errorMessage?: string;
  resultPayload?: unknown;
}

interface MarketplaceAgent {
  id: string;
  name: string;
  department: string;
  autonomyLevel: number;
  executionType: 'API' | 'Browser' | 'Hybrid';
  capabilities: string[];
}

interface DashboardPayload {
  workspaceStatus: WorkspaceStatus;
  agentsConfig: WorkspaceAgentRecord[];
  goals: WorkspaceGoalRecord[];
  budgets: WorkspaceBudgetRecord[];
  auditEvents: AuditEventRecord[];
}

type AssistantPhase = 'idle' | 'thinking' | 'optimized' | 'executing' | 'completed' | 'failed';

async function requestJson<T>(input: RequestInfo, init?: RequestInit): Promise<T> {
  const response = await fetch(input, {
    ...init,
    credentials: 'include',
    cache: 'no-store',
    headers: {
      ...(init?.headers ?? {}),
      ...(init?.body ? { 'content-type': 'application/json' } : {})
    }
  });
  const payload = (await response.json().catch(() => ({}))) as { message?: string } & T;
  if (!response.ok) {
    throw new Error(payload.message ?? 'Request failed');
  }

  return payload as T;
}

function normalize(value: string): string {
  return value.trim().toLowerCase();
}

function optimizePromptWithPromptIntelligence(rawPrompt: string): string {
  const normalized = rawPrompt.trim();
  if (!normalized) {
    return '';
  }

  return `Objective: ${normalized}\nConstraints: keep spend optimized, follow workspace governance, return actionable output and key evidence.`;
}

function isAllAgentsSmokeTestPrompt(prompt: string): boolean {
  const text = normalize(prompt);
  const allAgentsIntent =
    text.includes('all registered agents') ||
    text.includes('all agents') ||
    text.includes('38 agents');
  const smokeTestIntent =
    text.includes('smoke test') ||
    text.includes('production smoke') ||
    text.includes('validate every agent') ||
    text.includes('test every agent');
  return allAgentsIntent && smokeTestIntent;
}

function buildAgentScopedSmokeTestPrompt(
  optimizedPrompt: string,
  agent: WorkspaceAgentRecord
): string {
  return `${optimizedPrompt}
Agent under test: ${agent.id} (${agent.name})
Execution type: ${agent.executionType}
Run exactly one minimal, low-cost, read-only capability check.
Return only: status (PASS/FAIL/SKIPPED), one-line evidence, and failure_reason if not PASS.`;
}

function formatExecutionPayload(payload: unknown): string {
  if (payload === undefined || payload === null) {
    return 'No structured output returned yet.';
  }

  if (typeof payload === 'string') {
    return payload;
  }

  try {
    return JSON.stringify(payload, null, 2);
  } catch {
    return String(payload);
  }
}

function pickAgentForPrompt(prompt: string, enabledAgents: WorkspaceAgentRecord[]): WorkspaceAgentRecord | undefined {
  const text = normalize(prompt);
  const byId = new Map(enabledAgents.map((agent) => [agent.id, agent]));
  const byCapability = (keys: string[]): WorkspaceAgentRecord | undefined => {
    for (const agent of enabledAgents) {
      if (agent.capabilities.some((capability) => keys.includes(normalize(capability)))) {
        return agent;
      }
    }
    return undefined;
  };

  if (text.includes('lead') || text.includes('sales') || text.includes('prospect')) {
    return byId.get('lead-intelligence') ?? byId.get('sales-execution') ?? byCapability(['lead_generation']);
  }
  if (text.includes('campaign') || text.includes('ads') || text.includes('marketing') || text.includes('seo')) {
    return byId.get('paid-ads') ?? byId.get('content-social') ?? byId.get('seo-optimization');
  }
  if (text.includes('copy') || text.includes('brand') || text.includes('design') || text.includes('landing page')) {
    return byId.get('brand-identity') ?? byId.get('design-ux') ?? byId.get('multimedia-creation');
  }
  if (text.includes('code') || text.includes('app') || text.includes('deploy') || text.includes('bug')) {
    return byId.get('fullstack-dev') ?? byId.get('ai-engineering');
  }
  if (text.includes('audit') || text.includes('risk') || text.includes('compliance')) {
    return byId.get('audit-risk-intelligence') ?? byId.get('compliance-legal');
  }
  if (text.includes('finance') || text.includes('billing') || text.includes('budget')) {
    return byId.get('finance-billing') ?? byId.get('business-operations');
  }

  return byId.get('prompt-intelligence') ?? enabledAgents[0];
}

export function ControlPlaneDashboardClient(): JSX.Element {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [workspaceStatus, setWorkspaceStatus] = useState<WorkspaceStatus | null>(null);
  const [agents, setAgents] = useState<WorkspaceAgentRecord[]>([]);
  const [goals, setGoals] = useState<WorkspaceGoalRecord[]>([]);
  const [budgets, setBudgets] = useState<WorkspaceBudgetRecord[]>([]);
  const [auditEvents, setAuditEvents] = useState<AuditEventRecord[]>([]);
  const [executionJobs, setExecutionJobs] = useState<ExecutionJobRecord[]>([]);
  const [executionOutputByJobId, setExecutionOutputByJobId] = useState<Record<string, ExecutionJobRecord>>({});
  const [loadingOutputJobId, setLoadingOutputJobId] = useState<string | null>(null);
  const [selectedExecutionJobId, setSelectedExecutionJobId] = useState<string | null>(null);
  const [catalog, setCatalog] = useState<MarketplaceAgent[]>([]);
  const [selectedMarketplace, setSelectedMarketplace] = useState<string[]>([]);
  const [goalDraft, setGoalDraft] = useState({
    agentId: '',
    title: '',
    targetValue: '10',
    budgetLimit: '100000'
  });
  const [budgetDraft, setBudgetDraft] = useState<Record<string, string>>({});
  const [prompt, setPrompt] = useState('');
  const [assistantPhase, setAssistantPhase] = useState<AssistantPhase>('idle');
  const [assistantMessage, setAssistantMessage] = useState('Type a plain-English request to orchestrate the right agents automatically.');
  const [optimizedPrompt, setOptimizedPrompt] = useState('');
  const [selectedExecutionAgent, setSelectedExecutionAgent] = useState<WorkspaceAgentRecord | undefined>(undefined);
  const streamRef = useRef<EventSource | null>(null);

  async function loadSnapshot(): Promise<void> {
    const [dashboard, jobsPayload, marketplacePayload] = await Promise.all([
      requestJson<DashboardPayload>('/api/v1/dashboard'),
      requestJson<{ items: ExecutionJobRecord[] }>('/api/v1/execution/jobs'),
      requestJson<{ items: MarketplaceAgent[] }>('/api/v1/marketplace/agents')
    ]);

    setWorkspaceStatus(dashboard.workspaceStatus);
    setAgents(dashboard.agentsConfig ?? []);
    setGoals(dashboard.goals ?? []);
    setBudgets(dashboard.budgets ?? []);
    setAuditEvents(dashboard.auditEvents ?? []);
    setExecutionJobs(jobsPayload.items ?? []);
    setExecutionOutputByJobId((current) => {
      const next = { ...current };
      for (const job of jobsPayload.items ?? []) {
        next[job.id] = job;
      }
      return next;
    });
    setCatalog(marketplacePayload.items ?? []);
    setSelectedMarketplace((dashboard.agentsConfig ?? []).filter((item) => item.enabled).map((item) => item.id));

    if ((dashboard.agentsConfig ?? []).length > 0) {
      const enabledAgent = dashboard.agentsConfig.find((item) => item.enabled) ?? dashboard.agentsConfig[0];
      setGoalDraft((current) => ({
        ...current,
        agentId: current.agentId || enabledAgent.id
      }));
    }
  }

  useEffect(() => {
    let active = true;
    async function bootstrap(): Promise<void> {
      try {
        await loadSnapshot();
      } catch (error) {
        if (active) {
          toast.error(error instanceof Error ? error.message : 'Failed to load control plane');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void bootstrap();
    return () => {
      active = false;
      if (streamRef.current) {
        streamRef.current.close();
        streamRef.current = null;
      }
    };
  }, []);

  const activeGoals = useMemo(
    () => goals.filter((goal) => goal.status === 'active' || goal.status === 'at_risk').length,
    [goals]
  );
  const completedGoals = useMemo(
    () => goals.filter((goal) => goal.status === 'completed').length,
    [goals]
  );
  const totalBudget = useMemo(
    () => budgets.reduce((sum, item) => sum + item.monthlyCeiling, 0),
    [budgets]
  );
  const totalSpend = useMemo(
    () => budgets.reduce((sum, item) => sum + item.spent, 0),
    [budgets]
  );
  const enabledAgents = useMemo(() => agents.filter((agent) => agent.enabled), [agents]);
  const runningAgents = useMemo(
    () => agents.filter((agent) => agent.status === 'running').length,
    [agents]
  );
  const selectedExecutionJob = useMemo(
    () =>
      selectedExecutionJobId
        ? (executionOutputByJobId[selectedExecutionJobId] ??
          executionJobs.find((item) => item.id === selectedExecutionJobId))
        : undefined,
    [executionJobs, selectedExecutionJobId, executionOutputByJobId]
  );

  useEffect(() => {
    if (executionJobs.length === 0) {
      setSelectedExecutionJobId(null);
      return;
    }

    if (!selectedExecutionJobId || !executionJobs.some((item) => item.id === selectedExecutionJobId)) {
      setSelectedExecutionJobId(executionJobs[0].id);
    }
  }, [executionJobs, selectedExecutionJobId]);

  function updateJobInState(job: ExecutionJobRecord): void {
    setExecutionOutputByJobId((current) => ({
      ...current,
      [job.id]: job
    }));
    setExecutionJobs((current) => {
      const next = [...current];
      const index = next.findIndex((item) => item.id === job.id);
      if (index >= 0) {
        next[index] = job;
      } else {
        next.unshift(job);
      }
      return next.sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));
    });
  }

  async function loadExecutionOutput(jobId: string): Promise<void> {
    setSelectedExecutionJobId(jobId);
    setLoadingOutputJobId(jobId);
    try {
      const payload = await requestJson<{ item: ExecutionJobRecord }>(
        `/api/v1/execution/jobs/${encodeURIComponent(jobId)}`
      );
      updateJobInState(payload.item);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to load execution output');
    } finally {
      setLoadingOutputJobId((current) => (current === jobId ? null : current));
    }
  }

  function startExecutionStream(jobId: string): void {
    if (streamRef.current) {
      streamRef.current.close();
      streamRef.current = null;
    }

    const stream = new EventSource(`/api/v1/execution/jobs/${encodeURIComponent(jobId)}/stream`);
    stream.addEventListener('job', (event) => {
      try {
        const payload = JSON.parse((event as MessageEvent<string>).data) as ExecutionJobRecord;
        updateJobInState(payload);
        if (payload.status === 'running' || payload.status === 'queued') {
          setAssistantPhase('executing');
          setAssistantMessage(`Executing with ${payload.agentId}. Progress ${payload.progressPct}%.`);
        }
        if (payload.status === 'completed') {
          setAssistantPhase('completed');
          setAssistantMessage(`Execution completed by ${payload.agentId}.`);
        }
        if (payload.status === 'failed') {
          setAssistantPhase('failed');
          setAssistantMessage(payload.errorMessage ?? `Execution failed for ${payload.agentId}.`);
        }
      } catch {
        // Ignore malformed stream payloads
      }
    });
    stream.addEventListener('end', () => {
      stream.close();
      streamRef.current = null;
      void loadSnapshot();
    });
    stream.onerror = () => {
      stream.close();
      streamRef.current = null;
    };
    streamRef.current = stream;
  }

  async function patchAgent(agentId: string, payload: Partial<WorkspaceAgentRecord>): Promise<void> {
    setSaving(true);
    try {
      await requestJson<{ item: WorkspaceAgentRecord }>('/api/v1/workspace/agents', {
        method: 'PATCH',
        body: JSON.stringify({
          agentId,
          enabled: payload.enabled,
          autonomyLevel: payload.autonomyLevel,
          allowedActions: payload.allowedActions
        })
      });
      await loadSnapshot();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not update agent');
    } finally {
      setSaving(false);
    }
  }

  async function createGoal(): Promise<void> {
    if (!goalDraft.agentId || !goalDraft.title.trim()) {
      toast.error('Goal title and owner agent are required');
      return;
    }

    setSaving(true);
    try {
      await requestJson('/api/v1/goals', {
        method: 'POST',
        body: JSON.stringify({
          agentId: goalDraft.agentId,
          title: goalDraft.title,
          targetValue: Number(goalDraft.targetValue),
          budgetLimit: Number(goalDraft.budgetLimit)
        })
      });
      setGoalDraft((current) => ({
        ...current,
        title: ''
      }));
      await loadSnapshot();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not create goal');
    } finally {
      setSaving(false);
    }
  }

  async function patchGoalStatus(goalId: string, status: WorkspaceGoalRecord['status']): Promise<void> {
    setSaving(true);
    try {
      await requestJson('/api/v1/goals', {
        method: 'PATCH',
        body: JSON.stringify({
          goalId,
          status
        })
      });
      await loadSnapshot();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not update goal');
    } finally {
      setSaving(false);
    }
  }

  async function saveBudget(agentId: string): Promise<void> {
    const value = Number(budgetDraft[agentId] ?? '0');
    if (!Number.isFinite(value) || value <= 0) {
      toast.error('Monthly ceiling must be positive');
      return;
    }

    setSaving(true);
    try {
      await requestJson('/api/v1/budgets', {
        method: 'PATCH',
        body: JSON.stringify({
          agentId,
          monthlyCeiling: value
        })
      });
      await loadSnapshot();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not update budget');
    } finally {
      setSaving(false);
    }
  }

  async function executePrompt(): Promise<void> {
    if (!prompt.trim()) {
      toast.error('Type your objective first');
      return;
    }
    if (enabledAgents.length === 0) {
      toast.error('No enabled agents available');
      return;
    }

    setSaving(true);
    setAssistantPhase('thinking');
    setAssistantMessage('Prompt-intelligence is analyzing your request.');

    try {
      const optimized = optimizePromptWithPromptIntelligence(prompt);
      setOptimizedPrompt(optimized);
      setAssistantPhase('optimized');
      setAssistantMessage('Prompt optimized. Selecting the best execution agent.');

      if (isAllAgentsSmokeTestPrompt(optimized)) {
        setSelectedExecutionAgent(undefined);
        setAssistantPhase('executing');
        setAssistantMessage('All-agent smoke test detected. Queuing one governed job per enabled agent.');

        const startedJobs: ExecutionJobRecord[] = [];
        const queueFailures: string[] = [];
        for (const agent of enabledAgents) {
          try {
            const payload = await requestJson<{ item: ExecutionJobRecord }>('/api/v1/execution/jobs', {
              method: 'POST',
              body: JSON.stringify({
                agentId: agent.id,
                prompt: buildAgentScopedSmokeTestPrompt(optimized, agent)
              })
            });
            updateJobInState(payload.item);
            startedJobs.push(payload.item);
          } catch (error) {
            const message = error instanceof Error ? error.message : 'Could not queue job';
            queueFailures.push(`${agent.id}: ${message}`);
          }
        }

        if (startedJobs.length === 0) {
          throw new Error('Could not queue smoke test jobs for any enabled agent');
        }

        setAssistantMessage(
          `Smoke test fan-out queued ${startedJobs.length}/${enabledAgents.length} agent jobs.`
        );
        setPrompt('');
        toast.success(`Queued ${startedJobs.length} smoke test jobs`);
        if (queueFailures.length > 0) {
          toast.error(
            `Failed to queue ${queueFailures.length} jobs: ${queueFailures
              .slice(0, 3)
              .join(', ')}`
          );
        }
        startExecutionStream(startedJobs[0].id);
        return;
      }

      const target = pickAgentForPrompt(optimized, enabledAgents);
      if (!target) {
        throw new Error('No suitable enabled agent found');
      }
      setSelectedExecutionAgent(target);

      const payload = await requestJson<{ item: ExecutionJobRecord }>('/api/v1/execution/jobs', {
        method: 'POST',
        body: JSON.stringify({
          agentId: target.id,
          prompt: optimized
        })
      });
      updateJobInState(payload.item);
      setPrompt('');
      setAssistantPhase('executing');
      setAssistantMessage(`Execution started with ${target.name}. Streaming job updates now.`);
      startExecutionStream(payload.item.id);
      toast.success(`Execution started: ${target.name}`);
    } catch (error) {
      setAssistantPhase('failed');
      setAssistantMessage(error instanceof Error ? error.message : 'Could not start execution');
      toast.error(error instanceof Error ? error.message : 'Could not start execution');
    } finally {
      setSaving(false);
    }
  }

  async function saveMarketplace(): Promise<void> {
    if (selectedMarketplace.length === 0) {
      toast.error('Select at least one marketplace agent');
      return;
    }

    setSaving(true);
    try {
      await requestJson('/api/v1/marketplace/selection', {
        method: 'POST',
        body: JSON.stringify({
          selectedAgentIds: selectedMarketplace
        })
      });
      await loadSnapshot();
      toast.success('Workspace marketplace selection updated');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not update selection');
    } finally {
      setSaving(false);
    }
  }

  if (loading || !workspaceStatus) {
    return <p className="text-sm text-[hsl(var(--muted-foreground))]">Loading control plane...</p>;
  }

  return (
    <div className="space-y-5">
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <GlassStat label="Active Goals" value={activeGoals} />
        <GlassStat label="Completed Goals" value={completedGoals} />
        <GlassStat label="Running Agents" value={runningAgents} />
        <GlassStat label="Budget Usage" value={`$${totalSpend.toFixed(0)} / $${totalBudget.toFixed(0)}`} />
      </section>

      <GlassPanelStrong className="p-6">
        <div className="grid gap-4 xl:grid-cols-[1.3fr_0.7fr]">
          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[hsl(var(--muted-foreground))]">
              Main AI Agent Panel
            </p>
            <h2 className="text-2xl font-semibold text-slate-900">Tell the AI office what to do</h2>
            <p className="text-sm text-slate-600">
              Example: "Launch a marketing campaign for my SaaS", "Create landing page copy", or "Find 100 real estate leads".
            </p>
            <textarea
              className="glass-input min-h-28 w-full rounded-[12px] p-3 text-sm"
              placeholder="Describe your objective in plain English..."
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
            />
            <Button onClick={() => void executePrompt()} disabled={saving}>
              {saving ? 'Orchestrating...' : 'Run Autonomous Workflow'}
            </Button>
          </div>

          <div className="space-y-3 rounded-[14px] border border-[hsl(var(--border))] bg-white/58 p-4">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[hsl(var(--muted-foreground))]">
              Live orchestration
            </p>
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm">
                {assistantPhase === 'thinking' ? <Loader2 className="size-4 animate-spin text-[hsl(var(--primary))]" /> : <Brain className="size-4 text-[hsl(var(--primary))]" />}
                <span className="font-semibold text-slate-700">Thinking</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                {assistantPhase === 'optimized' || assistantPhase === 'executing' || assistantPhase === 'completed' ? <CheckCircle2 className="size-4 text-emerald-600" /> : <CircleDashed className="size-4 text-slate-400" />}
                <span className="font-semibold text-slate-700">Prompt optimized</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                {selectedExecutionAgent ? <Target className="size-4 text-[hsl(var(--primary))]" /> : <CircleDashed className="size-4 text-slate-400" />}
                <span className="font-semibold text-slate-700">
                  Agent selected: {selectedExecutionAgent?.name ?? 'pending'}
                </span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                {assistantPhase === 'executing' ? <Loader2 className="size-4 animate-spin text-[hsl(var(--primary))]" /> : assistantPhase === 'completed' ? <CheckCircle2 className="size-4 text-emerald-600" /> : <CircleDashed className="size-4 text-slate-400" />}
                <span className="font-semibold text-slate-700">Execution progress</span>
              </div>
            </div>
            <p className="rounded-xl border border-[hsl(var(--border))] bg-white/75 p-3 text-sm text-slate-700">
              {assistantMessage}
            </p>
            {optimizedPrompt ? (
              <div className="rounded-xl border border-[hsl(var(--border))] bg-white/55 p-3">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[hsl(var(--muted-foreground))]">
                  Optimized prompt
                </p>
                <p className="mt-1 whitespace-pre-wrap text-xs text-slate-600">{optimizedPrompt}</p>
              </div>
            ) : null}
          </div>
        </div>
      </GlassPanelStrong>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Agents</CardTitle>
            <CardDescription>Installed agents, autonomy level, usage state, and enable controls.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {agents.map((agent) => (
              <div key={agent.id} className="rounded-[12px] border border-[hsl(var(--border))] bg-white/55 p-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{agent.name}</p>
                    <p className="text-xs text-slate-600">{agent.description}</p>
                  </div>
                  <Badge variant={agent.status === 'degraded' || agent.status === 'blocked' ? 'danger' : 'secondary'}>
                    {agent.status}
                  </Badge>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <Badge variant="outline">Autonomy {agent.autonomyLevel}</Badge>
                  <Badge variant="outline">{agent.executionType}</Badge>
                  <Badge variant="outline">Usage ${agent.spentBudget.toFixed(0)}</Badge>
                  <Button
                    type="button"
                    size="sm"
                    variant={agent.enabled ? 'outline' : 'default'}
                    onClick={() => void patchAgent(agent.id, { enabled: !agent.enabled })}
                    disabled={saving}
                  >
                    {agent.enabled ? 'Disable' : 'Enable'}
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Goals</CardTitle>
            <CardDescription>Track progress and status with associated agents and KPIs.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid gap-2 md:grid-cols-2">
              <Input
                placeholder="Goal title"
                value={goalDraft.title}
                onChange={(event) => setGoalDraft((current) => ({ ...current, title: event.target.value }))}
              />
              <select
                className="glass-input h-11 rounded-[12px] px-3 text-sm"
                value={goalDraft.agentId}
                onChange={(event) => setGoalDraft((current) => ({ ...current, agentId: event.target.value }))}
              >
                <option value="">Associated agent</option>
                {agents.map((agent) => (
                  <option key={`${agent.id}-goal-owner`} value={agent.id}>
                    {agent.name}
                  </option>
                ))}
              </select>
              <Input
                type="number"
                placeholder="Target value"
                value={goalDraft.targetValue}
                onChange={(event) => setGoalDraft((current) => ({ ...current, targetValue: event.target.value }))}
              />
              <Input
                type="number"
                placeholder="Budget limit"
                value={goalDraft.budgetLimit}
                onChange={(event) => setGoalDraft((current) => ({ ...current, budgetLimit: event.target.value }))}
              />
            </div>
            <Button type="button" onClick={() => void createGoal()} disabled={saving}>
              Create Goal
            </Button>

            <div className="space-y-2">
              {goals.slice(0, 10).map((goal) => {
                const progress = goal.targetValue <= 0 ? 0 : Math.min(100, (goal.currentValue / goal.targetValue) * 100);
                return (
                  <div key={goal.id} className="rounded-[12px] border border-[hsl(var(--border))] bg-white/55 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-slate-900">{goal.title}</p>
                      <Badge variant={goal.status === 'at_risk' ? 'warning' : goal.status === 'completed' ? 'success' : 'secondary'}>
                        {goal.status}
                      </Badge>
                    </div>
                    <p className="mt-1 text-xs text-slate-600">Agent {goal.agentId} / KPI {goal.currentValue.toFixed(2)} of {goal.targetValue.toFixed(2)}</p>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-[hsl(var(--secondary))]">
                      <div className="h-full rounded-full bg-[hsl(var(--primary))]" style={{ width: `${progress}%` }} />
                    </div>
                    <div className="mt-2 flex gap-2">
                      <Button size="sm" variant="outline" onClick={() => void patchGoalStatus(goal.id, 'active')} disabled={saving}>
                        Active
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => void patchGoalStatus(goal.id, 'paused')} disabled={saving}>
                        Pause
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => void patchGoalStatus(goal.id, 'completed')} disabled={saving}>
                        Complete
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Budget Control</CardTitle>
            <CardDescription>Monthly spend by agent with trend and ceiling updates.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {budgets.map((budget) => (
              <div key={budget.agentId} className="rounded-[12px] border border-[hsl(var(--border))] bg-white/55 p-3">
                <div className="flex items-center justify-between gap-2 text-sm">
                  <p className="font-semibold text-slate-900">{budget.agentId}</p>
                  <Badge variant={budget.spent >= budget.monthlyCeiling ? 'danger' : 'secondary'}>
                    Burn ${budget.burnForecast.toFixed(0)}
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-slate-600">
                  Spent ${budget.spent.toFixed(0)} / ${budget.monthlyCeiling.toFixed(0)}
                </p>
                <div className="mt-2 flex gap-2">
                  <Input
                    type="number"
                    value={budgetDraft[budget.agentId] ?? String(budget.monthlyCeiling)}
                    onChange={(event) =>
                      setBudgetDraft((current) => ({
                        ...current,
                        [budget.agentId]: event.target.value
                      }))
                    }
                  />
                  <Button size="sm" onClick={() => void saveBudget(budget.agentId)} disabled={saving}>
                    Save
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Audit Timeline</CardTitle>
            <CardDescription>Agent actions, policy decisions, and risk signals.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {auditEvents.slice(0, 15).map((event) => (
              <div key={event.id} className="rounded-[12px] border border-[hsl(var(--border))] bg-white/55 p-3 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold text-slate-900">{event.action}</p>
                  <Badge variant={event.riskImpact >= 20 ? 'danger' : 'secondary'}>risk {event.riskImpact}</Badge>
                </div>
                <p className="mt-1 text-xs text-slate-600">
                  {event.agentId} / {event.status} / {new Date(event.createdAt).toLocaleString()}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>Execution Results</CardTitle>
            <CardDescription>Recent job activity with live progress, spend, and output viewer.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {executionJobs.length === 0 ? (
              <p className="text-sm text-[hsl(var(--muted-foreground))]">No execution jobs yet.</p>
            ) : null}
            {executionJobs.slice(0, 8).map((job) => (
              <div key={job.id} className="rounded-[12px] border border-[hsl(var(--border))] bg-white/55 p-3">
                <div className="flex items-center justify-between gap-2 text-sm">
                  <p className="font-semibold text-slate-900">{job.agentId}</p>
                  <Badge variant={job.status === 'failed' ? 'danger' : job.status === 'completed' ? 'success' : 'secondary'}>
                    {job.status}
                  </Badge>
                </div>
                <p className="mt-1 text-xs text-slate-600">{job.prompt}</p>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-[hsl(var(--secondary))]">
                  <div className="h-full rounded-full bg-[hsl(var(--primary))]" style={{ width: `${job.progressPct}%` }} />
                </div>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <p className="text-xs text-slate-600">
                    Progress {job.progressPct}% / Spend ${job.spentBudget.toFixed(0)} / Updated{' '}
                    {new Date(job.updatedAt).toLocaleTimeString()}
                  </p>
                  <Button
                    size="sm"
                    variant={selectedExecutionJobId === job.id ? 'default' : 'outline'}
                    onClick={() => void loadExecutionOutput(job.id)}
                    disabled={loadingOutputJobId === job.id}
                  >
                    {selectedExecutionJobId === job.id ? 'Selected' : 'View Output'}
                  </Button>
                </div>
              </div>
            ))}

            <div className="rounded-[12px] border border-[hsl(var(--border))] bg-white/60 p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[hsl(var(--muted-foreground))]">
                  Agent Output
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => (selectedExecutionJobId ? void loadExecutionOutput(selectedExecutionJobId) : undefined)}
                  disabled={!selectedExecutionJobId || loadingOutputJobId === selectedExecutionJobId}
                >
                  {loadingOutputJobId === selectedExecutionJobId ? 'Refreshing...' : 'Refresh Output'}
                </Button>
              </div>
              <p className="mt-1 text-sm font-semibold text-slate-900">
                {selectedExecutionJob
                  ? `${selectedExecutionJob.agentId} (${selectedExecutionJob.id})`
                  : 'Select a job to view output'}
              </p>
              {selectedExecutionJob?.errorMessage ? (
                <p className="mt-2 rounded-[10px] border border-red-200 bg-red-50/80 p-2 text-xs text-red-700">
                  {selectedExecutionJob.errorMessage}
                </p>
              ) : null}
              <div className="mt-2 rounded-[10px] border border-[hsl(var(--border))] bg-white/75 p-2">
                <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[hsl(var(--muted-foreground))]">
                  Result Payload
                </p>
                <pre className="mt-1 max-h-40 overflow-auto whitespace-pre-wrap break-all text-xs text-slate-700">
                  {selectedExecutionJob
                    ? formatExecutionPayload(selectedExecutionJob.resultPayload)
                    : 'No job selected.'}
                </pre>
              </div>
              <div className="mt-2 rounded-[10px] border border-[hsl(var(--border))] bg-white/75 p-2">
                <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[hsl(var(--muted-foreground))]">
                  Execution Logs
                </p>
                <pre className="mt-1 max-h-40 overflow-auto whitespace-pre-wrap break-all text-xs text-slate-700">
                  {selectedExecutionJob
                    ? selectedExecutionJob.logs.length > 0
                      ? selectedExecutionJob.logs.slice(-20).join('\n')
                      : 'No logs captured yet.'
                    : 'No job selected.'}
                </pre>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Marketplace Management</CardTitle>
            <CardDescription>Add or remove agents post-onboarding.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid max-h-96 gap-2 overflow-auto">
              {catalog.map((item) => {
                const selected = selectedMarketplace.includes(item.id);
                return (
                  <label
                    key={item.id}
                    className="flex items-start justify-between gap-3 rounded-[12px] border border-[hsl(var(--border))] bg-white/55 p-3 text-sm"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">{item.name}</p>
                      <p className="text-xs text-slate-600">
                        {item.department} / Autonomy {item.autonomyLevel} / {item.executionType}
                      </p>
                    </div>
                    <input
                      type="checkbox"
                      checked={selected}
                      onChange={(event) =>
                        setSelectedMarketplace((current) =>
                          event.target.checked
                            ? [...current, item.id]
                            : current.filter((agentId) => agentId !== item.id)
                        )
                      }
                    />
                  </label>
                );
              })}
            </div>
            <Button onClick={() => void saveMarketplace()} disabled={saving}>
              Save Marketplace Selection
            </Button>
          </CardContent>
        </Card>
      </div>

      <GlassPanel className="grid gap-4 p-5 md:grid-cols-3">
        <div className="flex items-start gap-2">
          <Brain className="mt-0.5 size-4 text-[hsl(var(--primary))]" />
          <div>
            <p className="text-sm font-semibold text-slate-900">Prompt intelligence first</p>
            <p className="text-xs text-slate-600">Requests are optimized before execution.</p>
          </div>
        </div>
        <div className="flex items-start gap-2">
          <Bot className="mt-0.5 size-4 text-[hsl(var(--primary))]" />
          <div>
            <p className="text-sm font-semibold text-slate-900">Automatic agent selection</p>
            <p className="text-xs text-slate-600">The workflow routes to the best enabled agent.</p>
          </div>
        </div>
        <div className="flex items-start gap-2">
          <ShieldCheck className="mt-0.5 size-4 text-[hsl(var(--primary))]" />
          <div>
            <p className="text-sm font-semibold text-slate-900">Governed execution</p>
            <p className="text-xs text-slate-600">Budget and audit guardrails remain enforced.</p>
          </div>
        </div>
      </GlassPanel>
    </div>
  );
}
