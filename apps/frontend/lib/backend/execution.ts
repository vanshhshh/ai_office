import { randomUUID } from 'node:crypto';
import { browserRuntimeController } from '../../../../services/infrastructure-core/browser-runtime/src/controller';
import { auditRiskController } from '../../../../services/governance-risk-engine/audit-risk-intelligence/src/controller';
import { saasBillingCoreController } from '../../../../services/operations-finance-engine/saas-billing-core/src/controller';
import type { TenantScope } from '../../../../packages/persistence-backplane/src/types';
import { ApiError } from './api-core';
import { scopedQuery } from './db';
import { initializeBackendRuntime } from './bootstrap';
import {
  AgentExecutionError,
  executeAgentCapabilityRun,
  hasAgentCapabilityRoute
} from './execution-router';

export type ExecutionJobStatus = 'queued' | 'running' | 'completed' | 'failed';

export interface ExecutionJobRecord {
  id: string;
  tenantId: string;
  workspaceId: string;
  agentId: string;
  objectiveId: string;
  prompt: string;
  executionType: string;
  queueJobId?: string;
  status: ExecutionJobStatus;
  runCost: number;
  spentBudget: number;
  progressPct: number;
  errorMessage?: string;
  resultPayload?: unknown;
  createdAt: string;
  updatedAt: string;
  logs: string[];
}

function nowIso(): string {
  return new Date().toISOString();
}

function defaultBrowserStartUrl(): string {
  const configured = process.env.BROWSER_RUNTIME_DEFAULT_START_URL?.trim();
  if (configured) {
    return configured;
  }

  return 'about:blank';
}

function urlFromPrompt(prompt: string): string {
  const match = prompt.match(/https?:\/\/[^\s]+/i);
  if (match?.[0]) {
    return match[0];
  }

  return defaultBrowserStartUrl();
}

function statusFromSnapshotState(
  state: string,
  successful?: boolean
): ExecutionJobStatus {
  if (state === 'active') {
    return 'running';
  }

  if (state === 'waiting' || state === 'paused' || state === 'delayed') {
    return 'queued';
  }

  if (state === 'completed') {
    return successful === false ? 'failed' : 'completed';
  }

  return 'failed';
}

function logsFromResultPayload(payload: unknown): string[] {
  if (!payload || typeof payload !== 'object') {
    return [];
  }

  const logs = (payload as Record<string, unknown>).logs;
  if (!Array.isArray(logs)) {
    return [];
  }

  return logs.filter((entry): entry is string => typeof entry === 'string');
}

function mergeResultPayloadLogs(payload: unknown, logs: string[]): unknown {
  const normalized = logs.filter((entry) => typeof entry === 'string' && entry.length > 0);
  const dedupe = (entries: string[]): string[] => {
    const seen = new Set<string>();
    const out: string[] = [];
    for (const entry of entries) {
      if (seen.has(entry)) {
        continue;
      }
      seen.add(entry);
      out.push(entry);
    }
    return out;
  };
  if (payload && typeof payload === 'object' && !Array.isArray(payload)) {
    const existing = logsFromResultPayload(payload);
    return {
      ...(payload as Record<string, unknown>),
      logs: dedupe([...existing, ...normalized]).slice(-200)
    };
  }

  return {
    payload,
    logs: dedupe(normalized)
  };
}

async function rowToRecord(
  scope: TenantScope,
  row: {
    id: string;
    tenant_id: string;
    workspace_id: string;
    agent_id: string;
    objective_id: string;
    prompt: string;
    execution_type: string;
    queue_job_id: string | null;
    status: ExecutionJobStatus;
    run_cost: number;
    spent_budget: number;
    progress_pct: number;
    error_message: string | null;
    result_payload: unknown;
    created_at: string;
    updated_at: string;
  },
  logs?: string[]
): Promise<ExecutionJobRecord> {
  const spendRows = await scopedQuery<{ spent: number }>(
    scope,
    `select coalesce(sum(amount), 0)::float8 as spent
     from spend_records
     where objective_id = $1`,
    [row.objective_id]
  );
  const spentBudget = Number(spendRows[0]?.spent ?? row.spent_budget ?? 0);

  return {
    id: row.id,
    tenantId: row.tenant_id,
    workspaceId: row.workspace_id,
    agentId: row.agent_id,
    objectiveId: row.objective_id,
    prompt: row.prompt,
    executionType: row.execution_type,
    queueJobId: row.queue_job_id ?? undefined,
    status: row.status,
    runCost: Number(row.run_cost),
    spentBudget,
    progressPct: Number(row.progress_pct),
    errorMessage: row.error_message ?? undefined,
    resultPayload: row.result_payload ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    logs: logs ?? logsFromResultPayload(row.result_payload)
  };
}

export async function enqueueExecutionJob(input: {
  scope: TenantScope;
  agentId: string;
  prompt: string;
}): Promise<ExecutionJobRecord> {
  initializeBackendRuntime();
  const agentId = input.agentId.trim();
  const prompt = input.prompt.trim();
  if (!agentId || !prompt) {
    throw new ApiError(400, 'agentId and prompt are required');
  }

  const agentRows = await scopedQuery<{
    agent_id: string;
    enabled: boolean;
    run_cost: number;
    monthly_budget: number;
    execution_type: string;
  }>(
    input.scope,
    `select agent_id, enabled, run_cost, monthly_budget, execution_type
     from workspace_agent_configs
     where tenant_id = $1 and workspace_id = $2 and agent_id = $3
     limit 1`,
    [input.scope.tenantId, input.scope.workspaceId, agentId]
  );
  const agent = agentRows[0];
  if (!agent || !agent.enabled) {
    throw new ApiError(400, `Agent ${agentId} is not enabled in this workspace`);
  }

  const objectiveId = `objective-${randomUUID()}`;
  const runCost = Number(agent.run_cost ?? 0);
  const monthlyBudget = Number(agent.monthly_budget ?? 0);
  const baseCost = Math.max(1, Math.floor(runCost > 0 ? runCost / 3 : 500));

  const quota = saasBillingCoreController.enforceQuotaWithBudgetGovernor({
    tenantId: input.scope.tenantId,
    workspaceId: input.scope.workspaceId,
    agentId,
    engineId: agentId,
    metric: 'actions_executed',
    quantity: 1,
    source: 'execution-console',
    objectiveId,
    estimatedCost: baseCost * 2,
    executionMode: 'real',
    commitBudgetOnAccept: false,
    meterToStripe: true
  });
  if (!quota.allowed) {
    throw new ApiError(402, quota.reason);
  }

  const id = `exec-${randomUUID()}`;
  const timestamp = nowIso();
  const routed = hasAgentCapabilityRoute(agentId);
  if (routed) {
    await scopedQuery(
      input.scope,
      `insert into execution_jobs (
        id, tenant_id, workspace_id, agent_id, objective_id, prompt, execution_type, queue_job_id,
        status, run_cost, spent_budget, progress_pct, created_at, updated_at
      ) values ($1,$2,$3,$4,$5,$6,$7,null,'running',$8,0,5,$9,$9)`,
      [
        id,
        input.scope.tenantId,
        input.scope.workspaceId,
        agentId,
        objectiveId,
        prompt,
        agent.execution_type,
        runCost,
        timestamp
      ]
    );

    await auditRiskController.recordAuditEvent({
      objectiveId,
      engineId: agentId,
      tenantId: input.scope.tenantId,
      workspaceId: input.scope.workspaceId,
      agentId,
      action: 'execution_job_started',
      status: 'success',
      riskImpact: 4
    });

    let logs: string[] = [];
    let nextStatus: ExecutionJobStatus = 'completed';
    let nextError: string | null = null;
    let nextProgress = 100;
    let nextResult: unknown = null;
    let spentBudget = 0;

    try {
      const result = await executeAgentCapabilityRun({
        scope: input.scope,
        agentId,
        prompt,
        objectiveId
      });
      logs = result.logs;
      nextProgress = result.progressPct;
      nextResult = mergeResultPayloadLogs(result.resultPayload, result.logs);
      const spendRows = await scopedQuery<{ spent: number }>(
        input.scope,
        `select coalesce(sum(amount), 0)::float8 as spent
         from spend_records
         where objective_id = $1`,
        [objectiveId]
      );
      spentBudget = Number(spendRows[0]?.spent ?? result.spentBudget ?? 0);

      await auditRiskController.recordAuditEvent({
        objectiveId,
        engineId: agentId,
        tenantId: input.scope.tenantId,
        workspaceId: input.scope.workspaceId,
        agentId,
        action: 'execution_job_completed',
        status: 'success',
        riskImpact: 3
      });
    } catch (error) {
      nextStatus = 'failed';
      nextError = error instanceof Error ? error.message : String(error);
      logs = error instanceof AgentExecutionError ? error.logs : [];
      nextResult = mergeResultPayloadLogs(
        {
          successful: false,
          error: nextError
        },
        logs
      );
      const spendRows = await scopedQuery<{ spent: number }>(
        input.scope,
        `select coalesce(sum(amount), 0)::float8 as spent
         from spend_records
         where objective_id = $1`,
        [objectiveId]
      );
      spentBudget = Number(spendRows[0]?.spent ?? 0);

      await auditRiskController.recordAuditEvent({
        objectiveId,
        engineId: agentId,
        tenantId: input.scope.tenantId,
        workspaceId: input.scope.workspaceId,
        agentId,
        action: 'execution_job_failed',
        status: 'failure',
        riskImpact: 20
      });
    }

    await scopedQuery(
      input.scope,
      `update execution_jobs
       set status = $4,
           progress_pct = $5,
           spent_budget = $6,
           error_message = $7,
           result_payload = $8,
           updated_at = now()
       where tenant_id = $1 and workspace_id = $2 and id = $3`,
      [
        input.scope.tenantId,
        input.scope.workspaceId,
        id,
        nextStatus,
        nextProgress,
        spentBudget,
        nextError,
        nextResult
      ]
    );

    const rows = await scopedQuery<{
      id: string;
      tenant_id: string;
      workspace_id: string;
      agent_id: string;
      objective_id: string;
      prompt: string;
      execution_type: string;
      queue_job_id: string | null;
      status: ExecutionJobStatus;
      run_cost: number;
      spent_budget: number;
      progress_pct: number;
      error_message: string | null;
      result_payload: unknown;
      created_at: string;
      updated_at: string;
    }>(
      input.scope,
      `select
        id, tenant_id, workspace_id, agent_id, objective_id, prompt, execution_type, queue_job_id,
        status, run_cost, spent_budget, progress_pct, error_message, result_payload, created_at::text, updated_at::text
       from execution_jobs
       where tenant_id = $1 and workspace_id = $2 and id = $3
       limit 1`,
      [input.scope.tenantId, input.scope.workspaceId, id]
    );
    const row = rows[0];
    if (!row) {
      throw new ApiError(500, 'Execution job result was not persisted');
    }
    return rowToRecord(input.scope, row, logs);
  }

  if (agent.execution_type !== 'Browser') {
    throw new ApiError(501, `No capability route configured for agent ${agentId}`);
  }

  const startUrl = urlFromPrompt(prompt);
  await browserRuntimeController.startBrowserRuntimeWorker();
  const queueJobId = await browserRuntimeController.enqueueBrowserRuntimeJob({
    tenantId: input.scope.tenantId,
    workspaceId: input.scope.workspaceId,
    objectiveId,
    agentId,
    engineId: agentId,
    startUrl,
    maxBudget: Math.max(baseCost * 2, monthlyBudget > 0 ? monthlyBudget : 10_000),
    actions: [
      {
        type: 'goto',
        url: startUrl,
        cost: baseCost
      },
      {
        type: 'wait_for',
        selector: 'body',
        timeoutMs: 20_000,
        cost: baseCost
      }
    ],
    maxSteps: 2
  });

  await scopedQuery(
    input.scope,
    `insert into execution_jobs (
      id, tenant_id, workspace_id, agent_id, objective_id, prompt, execution_type, queue_job_id,
      status, run_cost, spent_budget, progress_pct, created_at, updated_at
    ) values ($1,$2,$3,$4,$5,$6,$7,$8,'queued',$9,0,0,$10,$10)`,
    [
      id,
      input.scope.tenantId,
      input.scope.workspaceId,
      agentId,
      objectiveId,
      prompt,
      agent.execution_type,
      queueJobId,
      runCost,
      timestamp
    ]
  );

  await auditRiskController.recordAuditEvent({
    objectiveId,
    engineId: agentId,
    tenantId: input.scope.tenantId,
    workspaceId: input.scope.workspaceId,
    agentId,
    action: 'execution_job_queued',
    status: 'success',
    riskImpact: 4
  });

  const rows = await scopedQuery<{
    id: string;
    tenant_id: string;
    workspace_id: string;
    agent_id: string;
    objective_id: string;
    prompt: string;
    execution_type: string;
    queue_job_id: string | null;
    status: ExecutionJobStatus;
    run_cost: number;
    spent_budget: number;
    progress_pct: number;
    error_message: string | null;
    result_payload: unknown;
    created_at: string;
    updated_at: string;
  }>(
    input.scope,
    `select
      id, tenant_id, workspace_id, agent_id, objective_id, prompt, execution_type, queue_job_id,
      status, run_cost, spent_budget, progress_pct, error_message, result_payload, created_at::text, updated_at::text
     from execution_jobs
     where tenant_id = $1 and workspace_id = $2 and id = $3
     limit 1`,
    [input.scope.tenantId, input.scope.workspaceId, id]
  );
  const row = rows[0];
  if (!row) {
    throw new ApiError(500, 'Execution job was queued but not persisted');
  }

  return rowToRecord(input.scope, row);
}

export async function syncExecutionJob(
  scope: TenantScope,
  jobId: string
): Promise<ExecutionJobRecord | undefined> {
  initializeBackendRuntime();
  const rows = await scopedQuery<{
    id: string;
    tenant_id: string;
    workspace_id: string;
    agent_id: string;
    objective_id: string;
    prompt: string;
    execution_type: string;
    queue_job_id: string | null;
    status: ExecutionJobStatus;
    run_cost: number;
    spent_budget: number;
    progress_pct: number;
    error_message: string | null;
    result_payload: unknown;
    created_at: string;
    updated_at: string;
  }>(
    scope,
    `select
      id, tenant_id, workspace_id, agent_id, objective_id, prompt, execution_type, queue_job_id,
      status, run_cost, spent_budget, progress_pct, error_message, result_payload, created_at::text, updated_at::text
     from execution_jobs
     where tenant_id = $1 and workspace_id = $2 and id = $3
     limit 1`,
    [scope.tenantId, scope.workspaceId, jobId]
  );
  const row = rows[0];
  if (!row) {
    return undefined;
  }

  let nextStatus = row.status;
  let nextProgress = Number(row.progress_pct);
  let nextError = row.error_message;
  let nextResult = row.result_payload;
  let logs: string[] = [];

  if (row.queue_job_id) {
    await browserRuntimeController.startBrowserRuntimeWorker();
    const snapshot = await browserRuntimeController.getBrowserRuntimeJobSnapshot(row.queue_job_id);
    if (snapshot) {
      nextStatus = statusFromSnapshotState(snapshot.state, snapshot.result?.successful);
      nextProgress = Math.max(nextProgress, Number(snapshot.progressPct ?? 0));
      nextError =
        snapshot.failedReason ??
        snapshot.result?.error ??
        nextError;
      nextResult = snapshot.result ?? nextResult;
      logs = [...snapshot.logs];
    }
  }

  const spendRows = await scopedQuery<{ spent: number }>(
    scope,
    `select coalesce(sum(amount), 0)::float8 as spent
     from spend_records
     where objective_id = $1`,
    [row.objective_id]
  );
  const spentBudget = Number(spendRows[0]?.spent ?? row.spent_budget ?? 0);
  const currentResultJson = JSON.stringify(row.result_payload ?? null);
  const nextResultJson = JSON.stringify(nextResult ?? null);

  if (
    nextStatus !== row.status ||
    nextProgress !== Number(row.progress_pct) ||
    spentBudget !== Number(row.spent_budget) ||
    nextError !== row.error_message ||
    nextResultJson !== currentResultJson
  ) {
    await scopedQuery(
      scope,
      `update execution_jobs
       set status = $4,
           progress_pct = $5,
           spent_budget = $6,
           error_message = $7,
           result_payload = $8,
           updated_at = now()
       where tenant_id = $1 and workspace_id = $2 and id = $3`,
      [
        scope.tenantId,
        scope.workspaceId,
        jobId,
        nextStatus,
        nextProgress,
        spentBudget,
        nextError ?? null,
        nextResult ?? null
      ]
    );
  }

  return rowToRecord(
    scope,
    {
      ...row,
      status: nextStatus,
      progress_pct: nextProgress,
      spent_budget: spentBudget,
      error_message: nextError,
      result_payload: nextResult,
      updated_at: nowIso()
    },
    logs
  );
}

export async function listExecutionJobs(scope: TenantScope): Promise<ExecutionJobRecord[]> {
  const rows = await scopedQuery<{
    id: string;
    tenant_id: string;
    workspace_id: string;
    agent_id: string;
    objective_id: string;
    prompt: string;
    execution_type: string;
    queue_job_id: string | null;
    status: ExecutionJobStatus;
    run_cost: number;
    spent_budget: number;
    progress_pct: number;
    error_message: string | null;
    result_payload: unknown;
    created_at: string;
    updated_at: string;
  }>(
    scope,
    `select
      id, tenant_id, workspace_id, agent_id, objective_id, prompt, execution_type, queue_job_id,
      status, run_cost, spent_budget, progress_pct, error_message, result_payload, created_at::text, updated_at::text
     from execution_jobs
     where tenant_id = $1 and workspace_id = $2
     order by updated_at desc
     limit 120`,
    [scope.tenantId, scope.workspaceId]
  );

  const records: ExecutionJobRecord[] = [];
  for (const row of rows) {
    if (row.status === 'queued' || row.status === 'running') {
      const synced = await syncExecutionJob(scope, row.id);
      if (synced) {
        records.push(synced);
        continue;
      }
    }

    records.push(await rowToRecord(scope, row));
  }

  return records;
}
