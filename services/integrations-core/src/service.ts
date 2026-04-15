import { createHash } from 'node:crypto';
import {
  disconnectTenantConnection,
  exportTenantMcpServer,
  getConnectionById,
  initiateToolkitConnection,
  listAvailableToolkits as listComposioToolkits,
  listTenantConnections as listComposioTenantConnections,
  type ComposioConnection,
  type ComposioToolkit,
  type CustomApiKeyRecord,
  type McpServerExport
} from '../../../packages/composio-integration/src';
import {
  getTenantQueueMonitoring,
  type QueueMonitorSnapshot
} from '../../../packages/job-queue/src';
import {
  getSloSnapshot,
  type SloSnapshot
} from '../../../packages/observability-plane/src';
import { TOOLKIT_CRITICALITY } from '../../../packages/agent-framework/src/toolkit-criticality-map';
import { setConnectionsActive } from '../../operations-finance-engine/saas-billing-core/src/service';

export interface IntegrationScope {
  tenantId: string;
  workspaceId: string;
}

export interface TenantIntegrationRecord extends ComposioConnection {
  statusReason?: string;
}

export type IntegrationHealth = 'healthy' | 'degraded' | 'critical' | 'disconnected';

export interface ConnectedAppOverviewRecord {
  tenantId: string;
  workspaceId: string;
  toolkitSlug: string;
  toolkitName: string;
  connectionId?: string;
  connectionStatus: TenantIntegrationRecord['status'] | 'DISCONNECTED';
  health: IntegrationHealth;
  canReconnect: boolean;
  canDisconnect: boolean;
  lastActionAt?: string;
  lastActionSummary: string;
}

export interface IntegrationsPersistenceAdapter {
  upsertConnection(record: TenantIntegrationRecord): Promise<void> | void;
  listConnections(scope: IntegrationScope): Promise<TenantIntegrationRecord[]> | TenantIntegrationRecord[];
  deleteConnection(scope: IntegrationScope, connectionId: string): Promise<void> | void;
  upsertCustomApiKey(record: CustomApiKeyRecord): Promise<void> | void;
  listCustomApiKeys(scope: IntegrationScope): Promise<CustomApiKeyRecord[]> | CustomApiKeyRecord[];
  deleteCustomApiKey(scope: IntegrationScope, integrationSlug: string): Promise<void> | void;
}

export interface JobQueueMonitoringSnapshot extends QueueMonitorSnapshot {}
export interface ObservabilitySloMonitoringSnapshot extends SloSnapshot {}

export interface FallbackComplianceSloSnapshot {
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

const POPULAR_TOOLKITS: ComposioToolkit[] = [
  { slug: 'gmail', name: 'Gmail', categories: ['communication'], authSchemes: ['oauth2'], toolsCount: 0, triggersCount: 0 },
  { slug: 'googleads', name: 'Google Ads', categories: ['ads'], authSchemes: ['oauth2'], toolsCount: 0, triggersCount: 0 },
  { slug: 'meta_ads', name: 'Meta Ads', categories: ['ads'], authSchemes: ['oauth2'], toolsCount: 0, triggersCount: 0 },
  { slug: 'linkedin', name: 'LinkedIn', categories: ['social'], authSchemes: ['oauth2'], toolsCount: 0, triggersCount: 0 },
  { slug: 'hubspot', name: 'HubSpot', categories: ['crm'], authSchemes: ['oauth2'], toolsCount: 0, triggersCount: 0 },
  { slug: 'salesforce', name: 'Salesforce', categories: ['crm'], authSchemes: ['oauth2'], toolsCount: 0, triggersCount: 0 },
  { slug: 'apollo', name: 'Apollo', categories: ['prospecting'], authSchemes: ['api_key'], toolsCount: 0, triggersCount: 0 },
  { slug: 'whatsapp_business', name: 'WhatsApp Business', categories: ['communication'], authSchemes: ['oauth2'], toolsCount: 0, triggersCount: 0 },
  { slug: 'slack', name: 'Slack', categories: ['communication'], authSchemes: ['oauth2'], toolsCount: 0, triggersCount: 0 },
  { slug: 'notion', name: 'Notion', categories: ['knowledge'], authSchemes: ['oauth2'], toolsCount: 0, triggersCount: 0 },
  { slug: 'github', name: 'GitHub', categories: ['engineering'], authSchemes: ['oauth2'], toolsCount: 0, triggersCount: 0 },
  { slug: 'linear', name: 'Linear', categories: ['engineering'], authSchemes: ['oauth2'], toolsCount: 0, triggersCount: 0 },
  { slug: 'jira', name: 'Jira', categories: ['engineering'], authSchemes: ['oauth2'], toolsCount: 0, triggersCount: 0 },
  { slug: 'vercel', name: 'Vercel', categories: ['deployment'], authSchemes: ['oauth2'], toolsCount: 0, triggersCount: 0 },
  { slug: 'netlify', name: 'Netlify', categories: ['deployment'], authSchemes: ['oauth2'], toolsCount: 0, triggersCount: 0 },
  { slug: 'figma', name: 'Figma', categories: ['design'], authSchemes: ['oauth2'], toolsCount: 0, triggersCount: 0 },
  { slug: 'asana', name: 'Asana', categories: ['operations'], authSchemes: ['oauth2'], toolsCount: 0, triggersCount: 0 },
  { slug: 'clickup', name: 'ClickUp', categories: ['operations'], authSchemes: ['oauth2'], toolsCount: 0, triggersCount: 0 },
  { slug: 'microsoft_teams', name: 'Microsoft Teams', categories: ['communication'], authSchemes: ['oauth2'], toolsCount: 0, triggersCount: 0 },
  { slug: 'google_drive', name: 'Google Drive', categories: ['workspace'], authSchemes: ['oauth2'], toolsCount: 0, triggersCount: 0 },
  { slug: 'google_sheets', name: 'Google Sheets', categories: ['workspace'], authSchemes: ['oauth2'], toolsCount: 0, triggersCount: 0 },
  { slug: 'google_calendar', name: 'Google Calendar', categories: ['scheduling'], authSchemes: ['oauth2'], toolsCount: 0, triggersCount: 0 },
  { slug: 'supabase', name: 'Supabase', categories: ['database'], authSchemes: ['oauth2'], toolsCount: 0, triggersCount: 0 },
  { slug: 'shopify', name: 'Shopify', categories: ['commerce'], authSchemes: ['oauth2'], toolsCount: 0, triggersCount: 0 },
  { slug: 'bamboohr', name: 'BambooHR', categories: ['hr'], authSchemes: ['oauth2'], toolsCount: 0, triggersCount: 0 },
  { slug: 'ashby', name: 'Ashby', categories: ['hr'], authSchemes: ['oauth2'], toolsCount: 0, triggersCount: 0 },
  { slug: 'quickbooks', name: 'QuickBooks', categories: ['finance'], authSchemes: ['oauth2'], toolsCount: 0, triggersCount: 0 },
  { slug: 'xero', name: 'Xero', categories: ['finance'], authSchemes: ['oauth2'], toolsCount: 0, triggersCount: 0 },
  { slug: 'airtable', name: 'Airtable', categories: ['operations'], authSchemes: ['oauth2'], toolsCount: 0, triggersCount: 0 },
  { slug: 'shippo', name: 'Shippo', categories: ['logistics'], authSchemes: ['oauth2'], toolsCount: 0, triggersCount: 0 },
  { slug: 'easypost', name: 'EasyPost', categories: ['logistics'], authSchemes: ['oauth2'], toolsCount: 0, triggersCount: 0 },
  { slug: 'cloudbeds', name: 'Cloudbeds', categories: ['hospitality'], authSchemes: ['oauth2'], toolsCount: 0, triggersCount: 0 },
  { slug: 'calendly', name: 'Calendly', categories: ['scheduling'], authSchemes: ['oauth2'], toolsCount: 0, triggersCount: 0 },
  { slug: 'stripe', name: 'Stripe', categories: ['payments'], authSchemes: ['oauth2'], toolsCount: 0, triggersCount: 0 },
  { slug: 'instagram', name: 'Instagram', categories: ['social'], authSchemes: ['oauth2'], toolsCount: 0, triggersCount: 0 },
  { slug: 'x', name: 'X (Twitter)', categories: ['social'], authSchemes: ['oauth2'], toolsCount: 0, triggersCount: 0 }
];

const connections = new Map<string, TenantIntegrationRecord>();
const customApiKeys = new Map<string, CustomApiKeyRecord>();
let persistenceAdapter: IntegrationsPersistenceAdapter | undefined;

function strictRuntime(): boolean {
  return process.env.AI_OFFICE_ENFORCE_REAL_MODE === 'true';
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function requirePersistenceAdapter(): IntegrationsPersistenceAdapter | undefined {
  if (!persistenceAdapter && strictRuntime()) {
    throw new Error('Integrations persistence adapter is required for production runtime');
  }

  return persistenceAdapter;
}

function nowIso(): string {
  return new Date().toISOString();
}

function scopeKey(scope: IntegrationScope): string {
  return `${scope.tenantId}:${scope.workspaceId}`;
}

function connectionKey(scope: IntegrationScope, connectionId: string): string {
  return `${scopeKey(scope)}:${connectionId}`;
}

function customKey(scope: IntegrationScope, integrationSlug: string): string {
  return `${scopeKey(scope)}:${integrationSlug}`;
}

function maskApiKey(input: string): string {
  if (input.length <= 8) {
    return '*'.repeat(Math.max(4, input.length));
  }

  return `${input.slice(0, 4)}${'*'.repeat(Math.max(4, input.length - 8))}${input.slice(-4)}`;
}

function keyRef(scope: IntegrationScope, integrationSlug: string, apiKey: string): string {
  const digest = createHash('sha256').update(apiKey).digest('hex');
  return `vault://tenant/${scope.tenantId}/workspace/${scope.workspaceId}/${integrationSlug}/${digest.slice(0, 16)}`;
}

function integrationHealth(record: TenantIntegrationRecord | undefined): IntegrationHealth {
  if (!record || record.status === 'DISCONNECTED') {
    return 'disconnected';
  }

  if (record.status === 'FAILED' || record.status === 'EXPIRED') {
    return 'critical';
  }

  if (record.status === 'INITIATED' || record.status === 'INACTIVE') {
    return 'degraded';
  }

  const updatedAt = Date.parse(record.updatedAt);
  if (Number.isNaN(updatedAt)) {
    return 'healthy';
  }

  const staleMs = 1000 * 60 * 60 * 48;
  if (Date.now() - updatedAt > staleMs) {
    return 'degraded';
  }

  return 'healthy';
}

function integrationSummary(record: TenantIntegrationRecord | undefined): string {
  if (!record) {
    return 'No active connection';
  }

  if (record.status === 'ACTIVE') {
    return 'Connection healthy and action-ready';
  }

  if (record.status === 'INITIATED') {
    return 'OAuth authorization in progress';
  }

  if (record.status === 'FAILED') {
    return 'Connection failed. Reconnect is required.';
  }

  if (record.status === 'DISCONNECTED') {
    return 'Connection disconnected by operator';
  }

  return `Connection status: ${record.status}`;
}

async function persistConnection(record: TenantIntegrationRecord): Promise<void> {
  const adapter = requirePersistenceAdapter();
  if (!adapter) {
    return;
  }

  await adapter.upsertConnection(record);
}

async function persistCustomApiKey(record: CustomApiKeyRecord): Promise<void> {
  const adapter = requirePersistenceAdapter();
  if (!adapter) {
    return;
  }

  await adapter.upsertCustomApiKey(record);
}

async function syncConnectionsUsage(scope: IntegrationScope): Promise<void> {
  const currentConnections = await listConnections(scope);
  const activeConnections = currentConnections.filter(
    (record) => record.status === 'ACTIVE' || record.status === 'INITIATED'
  ).length;

  setConnectionsActive({
    tenantId: scope.tenantId,
    workspaceId: scope.workspaceId,
    activeConnections,
    source: 'integrations-core',
    note: 'Connected toolkit gauge synchronized',
    meterToStripe: true
  });
}

export function setIntegrationsPersistenceAdapter(
  adapter?: IntegrationsPersistenceAdapter
): void {
  persistenceAdapter = adapter;
}

export async function listAvailableToolkits(limit = 100): Promise<ComposioToolkit[]> {
  let fromComposio: ComposioToolkit[] = [];
  let providerQuerySucceeded = false;
  try {
    fromComposio = await listComposioToolkits(limit);
    providerQuerySucceeded = true;
  } catch (error) {
    const fallbackMode = strictRuntime() ? 'strict-mode empty catalog' : 'curated fallback catalog';
    console.warn(
      `[integrations-core] toolkit discovery degraded; using ${fallbackMode}: ${errorMessage(error)}`
    );
  }

  if (providerQuerySucceeded) {
    if (fromComposio.length === 0) {
      console.warn(
        `[integrations-core] provider returned zero toolkits for current COMPOSIO_API_KEY (${strictRuntime() ? 'strict runtime' : 'non-strict runtime'})`
      );
      if (strictRuntime()) {
        return [];
      }
      return POPULAR_TOOLKITS.slice(0, Math.max(1, limit));
    }

    const curatedBySlug = new Map<string, ComposioToolkit>(
      POPULAR_TOOLKITS.map((toolkit) => [toolkit.slug, toolkit])
    );
    return fromComposio.map((toolkit) => ({
      ...curatedBySlug.get(toolkit.slug),
      ...toolkit
    }));
  }

  if (strictRuntime()) {
    return [];
  }

  return POPULAR_TOOLKITS.slice(0, Math.max(1, limit));
}

export async function initiateConnect(input: {
  tenantId: string;
  workspaceId: string;
  toolkitSlug: string;
  callbackUrl?: string;
  authConfigId?: string;
  scopes?: string[];
}): Promise<TenantIntegrationRecord> {
  const scope = {
    tenantId: input.tenantId,
    workspaceId: input.workspaceId
  };
  const initiated = await initiateToolkitConnection({
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    toolkitSlug: input.toolkitSlug,
    callbackUrl: input.callbackUrl,
    authConfigId: input.authConfigId
  });

  const timestamp = nowIso();
  const record: TenantIntegrationRecord = {
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    userId: initiated.userId,
    toolkitSlug: input.toolkitSlug,
    connectionId: initiated.connectionId,
    status: initiated.status,
    scopes: input.scopes ?? [],
    redirectUrl: initiated.redirectUrl,
    authConfigId: input.authConfigId,
    connectedAt: timestamp,
    updatedAt: timestamp
  };

  connections.set(connectionKey(scope, record.connectionId), record);
  await persistConnection(record);
  await syncConnectionsUsage(scope).catch(() => {
    // never block integration onboarding because of billing sync failures
  });
  return record;
}

export async function handleCallback(input: {
  tenantId: string;
  workspaceId: string;
  connectionId: string;
  toolkitSlug?: string;
  status?: string;
}): Promise<TenantIntegrationRecord> {
  const scope = {
    tenantId: input.tenantId,
    workspaceId: input.workspaceId
  };
  const existing = connections.get(connectionKey(scope, input.connectionId));
  const fromComposio = await getConnectionById({
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    connectionId: input.connectionId
  });
  const resolved: TenantIntegrationRecord = {
    ...fromComposio,
    toolkitSlug: input.toolkitSlug ?? fromComposio.toolkitSlug,
    status:
      input.status === 'success' ? 'ACTIVE' : input.status === 'failed' ? 'FAILED' : fromComposio.status,
    scopes: existing?.scopes ?? [],
    updatedAt: nowIso(),
    connectedAt: existing?.connectedAt ?? fromComposio.connectedAt
  };

  connections.set(connectionKey(scope, resolved.connectionId), resolved);
  await persistConnection(resolved);
  await syncConnectionsUsage(scope).catch(() => {
    // never block callback handling because of billing sync failures
  });
  return resolved;
}

export async function listConnections(scope: IntegrationScope): Promise<TenantIntegrationRecord[]> {
  const adapter = requirePersistenceAdapter();
  let providerError: unknown;
  try {
    const providerConnections = await listComposioTenantConnections(scope);
    for (const record of providerConnections) {
      const merged: TenantIntegrationRecord = {
        ...record,
        scopes: [],
        updatedAt: nowIso()
      };
      connections.set(connectionKey(scope, record.connectionId), merged);
      if (adapter) {
        await adapter.upsertConnection(merged);
      }
    }
  } catch (error) {
    providerError = error;
    console.warn(
      `[integrations-core] provider connection sync degraded for ${scope.tenantId}/${scope.workspaceId}: ${errorMessage(error)}`
    );
  }

  if (adapter) {
    const persisted = await adapter.listConnections(scope);
    if (persisted.length > 0 || providerError) {
      return persisted.filter((record) => record.status !== 'DISCONNECTED');
    }
  }

  return Array.from(connections.values()).filter(
    (record) =>
      record.tenantId === scope.tenantId &&
      record.workspaceId === scope.workspaceId &&
      record.status !== 'DISCONNECTED'
  );
}

export async function connectedAppsOverview(
  scope: IntegrationScope
): Promise<ConnectedAppOverviewRecord[]> {
  const [toolkits, activeConnections] = await Promise.all([
    listAvailableToolkits(120),
    listConnections(scope)
  ]);
  const scopedAllConnections = Array.from(connections.values()).filter(
    (record) => record.tenantId === scope.tenantId && record.workspaceId === scope.workspaceId
  );

  const connectionByToolkit = new Map<string, TenantIntegrationRecord>();
  for (const record of [...scopedAllConnections, ...activeConnections]) {
    const existing = connectionByToolkit.get(record.toolkitSlug);
    if (!existing) {
      connectionByToolkit.set(record.toolkitSlug, record);
      continue;
    }

    if (Date.parse(record.updatedAt) > Date.parse(existing.updatedAt)) {
      connectionByToolkit.set(record.toolkitSlug, record);
    }
  }

  return toolkits.map((toolkit) => {
    const connection = connectionByToolkit.get(toolkit.slug);
    const health = integrationHealth(connection);
    return {
      tenantId: scope.tenantId,
      workspaceId: scope.workspaceId,
      toolkitSlug: toolkit.slug,
      toolkitName: toolkit.name,
      connectionId: connection?.connectionId,
      connectionStatus: connection?.status ?? 'DISCONNECTED',
      health,
      canReconnect: health !== 'healthy',
      canDisconnect: Boolean(connection && connection.status !== 'DISCONNECTED'),
      lastActionAt: connection?.updatedAt,
      lastActionSummary: integrationSummary(connection)
    };
  });
}

export async function reconnectConnection(input: {
  tenantId: string;
  workspaceId: string;
  toolkitSlug?: string;
  connectionId?: string;
  callbackUrl?: string;
  authConfigId?: string;
  scopes?: string[];
}): Promise<TenantIntegrationRecord> {
  const scope = {
    tenantId: input.tenantId,
    workspaceId: input.workspaceId
  };
  let toolkitSlug = input.toolkitSlug;
  if (!toolkitSlug && input.connectionId) {
    const existing = Array.from(connections.values()).find(
      (record) =>
        record.tenantId === scope.tenantId &&
        record.workspaceId === scope.workspaceId &&
        record.connectionId === input.connectionId
    );
    toolkitSlug = existing?.toolkitSlug;
  }

  if (!toolkitSlug) {
    throw new Error('toolkitSlug or connectionId is required for reconnect');
  }

  const existingActive = Array.from(connections.values()).filter(
    (record) =>
      record.tenantId === scope.tenantId &&
      record.workspaceId === scope.workspaceId &&
      record.toolkitSlug === toolkitSlug &&
      record.status !== 'DISCONNECTED'
  );
  for (const record of existingActive) {
    const disconnectedRecord: TenantIntegrationRecord = {
      ...record,
      status: 'DISCONNECTED',
      updatedAt: nowIso(),
      statusReason: 'Superseded by reconnect workflow'
    };
    connections.set(connectionKey(scope, disconnectedRecord.connectionId), disconnectedRecord);
    await persistConnection(disconnectedRecord);
  }

  return initiateConnect({
    tenantId: scope.tenantId,
    workspaceId: scope.workspaceId,
    toolkitSlug,
    callbackUrl: input.callbackUrl,
    authConfigId: input.authConfigId,
    scopes: input.scopes
  });
}

export async function connectedToolkitSlugs(scope: IntegrationScope): Promise<string[]> {
  const current = await listConnections(scope);
  return current
    .filter((record) => record.status === 'ACTIVE' || record.status === 'INITIATED')
    .map((record) => record.toolkitSlug);
}

export async function disconnect(input: {
  tenantId: string;
  workspaceId: string;
  connectionId: string;
}): Promise<boolean> {
  const scope = {
    tenantId: input.tenantId,
    workspaceId: input.workspaceId
  };

  await disconnectTenantConnection(input.connectionId);

  const existing = connections.get(connectionKey(scope, input.connectionId));
  if (existing) {
    const updated: TenantIntegrationRecord = {
      ...existing,
      status: 'DISCONNECTED',
      updatedAt: nowIso()
    };
    connections.set(connectionKey(scope, input.connectionId), updated);
    await persistConnection(updated);
  }

  const adapter = requirePersistenceAdapter();
  if (adapter) {
    await adapter.deleteConnection(scope, input.connectionId);
  }

  await syncConnectionsUsage(scope).catch(() => {
    // never block disconnection because of billing sync failures
  });

  return true;
}

export async function upsertCustomApiKey(input: {
  tenantId: string;
  workspaceId: string;
  integrationSlug: string;
  label: string;
  apiKey: string;
}): Promise<CustomApiKeyRecord> {
  const scope = {
    tenantId: input.tenantId,
    workspaceId: input.workspaceId
  };

  const existing = customApiKeys.get(customKey(scope, input.integrationSlug));
  const timestamp = nowIso();
  const record: CustomApiKeyRecord = {
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    integrationSlug: input.integrationSlug,
    label: input.label,
    maskedKey: maskApiKey(input.apiKey),
    keyRef: keyRef(scope, input.integrationSlug, input.apiKey),
    status: 'active',
    createdAt: existing?.createdAt ?? timestamp,
    updatedAt: timestamp
  };

  customApiKeys.set(customKey(scope, input.integrationSlug), record);
  await persistCustomApiKey(record);
  return record;
}

export async function listCustomApiKeys(scope: IntegrationScope): Promise<CustomApiKeyRecord[]> {
  const adapter = requirePersistenceAdapter();
  if (adapter) {
    const persisted = await adapter.listCustomApiKeys(scope);
    if (persisted.length > 0) {
      return persisted;
    }
  }

  return Array.from(customApiKeys.values()).filter(
    (item) => item.tenantId === scope.tenantId && item.workspaceId === scope.workspaceId
  );
}

export async function revokeCustomApiKey(input: {
  tenantId: string;
  workspaceId: string;
  integrationSlug: string;
}): Promise<boolean> {
  const scope = {
    tenantId: input.tenantId,
    workspaceId: input.workspaceId
  };
  const key = customKey(scope, input.integrationSlug);
  const existing = customApiKeys.get(key);
  if (!existing) {
    return false;
  }

  const revoked: CustomApiKeyRecord = {
    ...existing,
    status: 'revoked',
    updatedAt: nowIso()
  };
  customApiKeys.set(key, revoked);
  await persistCustomApiKey(revoked);

  const adapter = requirePersistenceAdapter();
  if (adapter) {
    await adapter.deleteCustomApiKey(scope, input.integrationSlug);
  }

  return true;
}

export async function exportMcp(input: {
  tenantId: string;
  workspaceId: string;
  toolkits: string[];
}): Promise<McpServerExport> {
  return exportTenantMcpServer({
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    toolkits: input.toolkits
  });
}

export async function jobQueueMonitoring(scope: IntegrationScope): Promise<JobQueueMonitoringSnapshot> {
  return getTenantQueueMonitoring(scope);
}

export async function observabilitySloMonitoring(
  scope: IntegrationScope
): Promise<ObservabilitySloMonitoringSnapshot> {
  return getSloSnapshot(scope);
}

function criticalToolkitSet(): Set<string> {
  const slugs = new Set<string>();
  for (const record of Object.values(TOOLKIT_CRITICALITY)) {
    for (const [toolkitSlug, level] of Object.entries(record)) {
      if (level === 'critical') {
        slugs.add(toolkitSlug);
      }
    }
  }
  return slugs;
}

export async function fallbackComplianceSloMonitoring(
  scope: IntegrationScope
): Promise<FallbackComplianceSloSnapshot> {
  const [slo, overview] = await Promise.all([
    observabilitySloMonitoring(scope),
    connectedAppsOverview(scope)
  ]);

  const criticalSlugs = criticalToolkitSet();
  const criticalApps = overview.filter(
    (item) =>
      criticalSlugs.has(item.toolkitSlug) &&
      item.connectionStatus !== 'DISCONNECTED'
  );
  const healthyCritical = criticalApps.filter(
    (item) => item.health === 'healthy' && item.connectionStatus === 'ACTIVE'
  );

  const nowMs = Date.now();
  const ongoingIncidentDurations = criticalApps
    .filter((item) => item.health !== 'healthy' && Boolean(item.lastActionAt))
    .map((item) => {
      const lastActionMs = Date.parse(item.lastActionAt as string);
      if (Number.isNaN(lastActionMs)) {
        return 0;
      }
      return Math.max(0, nowMs - lastActionMs);
    })
    .filter((duration) => duration > 0);

  const recoveryTimeMinutes =
    ongoingIncidentDurations.length === 0
      ? 0
      : Number(
          (
            ongoingIncidentDurations.reduce((sum, duration) => sum + duration, 0) /
            ongoingIncidentDurations.length /
            60_000
          ).toFixed(3)
        );

  const criticalConnectionUptimePct =
    criticalApps.length === 0
      ? 100
      : Number(((healthyCritical.length / criticalApps.length) * 100).toFixed(3));

  const targets = {
    fallbackRateMax: 0.1,
    recoveryTimeMaxMinutes: 30,
    criticalConnectionUptimeMinPct: 99
  } as const;

  return {
    tenantId: scope.tenantId,
    workspaceId: scope.workspaceId,
    observedAt: nowIso(),
    fallbackRate: Number(slo.fallbackRate.toFixed(6)),
    errorRate: Number(slo.errorRate.toFixed(6)),
    actionSuccessRate: Number(slo.actionSuccessRate.toFixed(6)),
    recoveryTimeMinutes,
    criticalConnectionUptimePct,
    targets,
    status: {
      fallbackRate: slo.fallbackRate <= targets.fallbackRateMax ? 'pass' : 'fail',
      recoveryTime: recoveryTimeMinutes <= targets.recoveryTimeMaxMinutes ? 'pass' : 'fail',
      criticalConnectionUptime:
        criticalConnectionUptimePct >= targets.criticalConnectionUptimeMinPct
          ? 'pass'
          : 'fail'
    }
  };
}
