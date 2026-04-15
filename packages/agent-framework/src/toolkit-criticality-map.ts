export type ToolkitCriticalityLevel = 'critical' | 'high' | 'medium' | 'low';

export interface ToolkitCriticalityScope {
  tenantId: string;
  workspaceId: string;
}

export interface ToolkitCriticalityOverrideRecord extends ToolkitCriticalityScope {
  agentId: string;
  toolkitSlug: string;
  level: ToolkitCriticalityLevel;
  updatedAt: string;
  updatedBy?: string;
}

export interface ToolkitCriticalityOverridePersistenceAdapter {
  upsertOverride(record: ToolkitCriticalityOverrideRecord): Promise<void> | void;
  listOverrides(
    scope: ToolkitCriticalityScope & { agentId?: string }
  ): Promise<ToolkitCriticalityOverrideRecord[]> | ToolkitCriticalityOverrideRecord[];
  deleteOverride(input: {
    tenantId: string;
    workspaceId: string;
    agentId: string;
    toolkitSlug: string;
  }): Promise<void> | void;
}

const PRIORITY_WEIGHT: Record<ToolkitCriticalityLevel, number> = {
  critical: 4,
  high: 3,
  medium: 2,
  low: 1
};

const critical: ToolkitCriticalityLevel = 'critical';
const high: ToolkitCriticalityLevel = 'high';
const medium: ToolkitCriticalityLevel = 'medium';
const low: ToolkitCriticalityLevel = 'low';

const overrideRecords = new Map<string, ToolkitCriticalityOverrideRecord>();
let overridePersistenceAdapter: ToolkitCriticalityOverridePersistenceAdapter | undefined;

function nowIso(): string {
  return new Date().toISOString();
}

function normalizeLevel(input: string | ToolkitCriticalityLevel): ToolkitCriticalityLevel {
  switch (input) {
    case 'critical':
    case 'high':
    case 'medium':
    case 'low':
      return input;
    default:
      return 'medium';
  }
}

function overrideKey(input: {
  tenantId: string;
  workspaceId: string;
  agentId: string;
  toolkitSlug: string;
}): string {
  return `${input.tenantId}:${input.workspaceId}:${input.agentId}:${input.toolkitSlug}`;
}

function resolveOverrideRecord(input: {
  tenantId?: string;
  workspaceId?: string;
  agentId: string;
  toolkitSlug: string;
}): ToolkitCriticalityOverrideRecord | undefined {
  if (!input.tenantId || !input.workspaceId) {
    return undefined;
  }

  return overrideRecords.get(
    overrideKey({
      tenantId: input.tenantId,
      workspaceId: input.workspaceId,
      agentId: input.agentId,
      toolkitSlug: input.toolkitSlug
    })
  );
}

function baseRecordForAgent(agentId: string): Record<string, ToolkitCriticalityLevel> {
  return TOOLKIT_CRITICALITY[agentId] ?? {};
}

export const TOOLKIT_CRITICALITY: Record<
  string,
  Record<string, ToolkitCriticalityLevel>
> = {
  'executive-orchestrator': {
    slack: high,
    notion: high,
    google_sheets: high
  },
  'universal-intelligence': {
    notion: high
  },
  'lead-intelligence': {
    hubspot: critical,
    salesforce: high,
    apollo: medium
  },
  'outreach-communication': {
    gmail: critical,
    linkedin: high,
    whatsapp_business: medium,
    slack: medium
  },
  'sales-execution': {
    hubspot: critical,
    salesforce: critical,
    gmail: medium
  },
  'content-social': {
    linkedin: high,
    instagram: medium,
    x: medium
  },
  'paid-ads': {
    googleads: critical,
    meta_ads: critical,
    linkedin: high
  },
  'seo-optimization': {
    notion: high,
    google_sheets: medium
  },
  'fullstack-dev': {
    github: critical,
    linear: high,
    jira: high,
    vercel: high,
    netlify: high,
    supabase: high
  },
  'devops-reliability': {
    github: critical,
    vercel: high,
    netlify: high
  },
  'performance-security': {
    vercel: high,
    netlify: high
  },
  'design-ux': {
    figma: critical,
    notion: high
  },
  'multimedia-creation': {
    google_drive: high,
    notion: high
  },
  'brand-identity': {
    notion: high
  },
  'ai-engineering': {
    github: critical
  },
  'prompt-intelligence': {
    linear: high,
    notion: medium
  },
  'multi-agent-orchestrator': {
    slack: medium,
    notion: medium
  },
  'business-operations': {
    asana: critical,
    clickup: critical,
    slack: high,
    microsoft_teams: high
  },
  'finance-billing': {
    stripe: critical
  },
  'supply-chain': {
    shopify: critical,
    google_sheets: critical,
    airtable: high,
    supabase: medium,
    quickbooks: high,
    xero: high
  },
  'hr-talent': {
    bamboohr: critical,
    ashby: high
  },
  'healthcare-operations': {
    google_calendar: high,
    calendly: high,
    slack: medium
  },
  'insurance-intelligence': {
    asana: high,
    clickup: high,
    notion: medium
  },
  'trade-logistics': {
    shippo: critical,
    easypost: high,
    slack: medium,
    microsoft_teams: medium
  },
  'hospitality-management': {
    cloudbeds: critical,
    google_calendar: high,
    calendly: high
  },
  'compliance-legal': {
    notion: medium
  },
  'security-zero-trust': {
    slack: medium
  },
  'audit-risk-intelligence': {
    google_sheets: medium,
    notion: medium
  },
  'infrastructure-management': {
    vercel: medium,
    netlify: medium
  },
  'service-support': {
    slack: medium,
    asana: medium
  },
  'performance-evaluation': {
    google_sheets: high
  },
  'knowledge-graph': {
    notion: medium
  },
  'reputation-monitoring': {
    slack: high,
    notion: medium
  },
  'simulation-war-engine': {
    notion: high
  },
  'autonomous-research': {
    linear: high,
    notion: medium
  },
  'goal-objective-engine': {
    notion: medium
  },
  'budget-governor': {
    google_sheets: medium
  },
  'human-oversight-console': {
    slack: medium
  }
};

export function setToolkitCriticalityOverridePersistenceAdapter(
  adapter?: ToolkitCriticalityOverridePersistenceAdapter
): void {
  overridePersistenceAdapter = adapter;
}

export function listToolkitCriticalityOverrides(scope: {
  tenantId: string;
  workspaceId: string;
  agentId?: string;
}): ToolkitCriticalityOverrideRecord[] {
  return Array.from(overrideRecords.values()).filter((record) => {
    if (record.tenantId !== scope.tenantId || record.workspaceId !== scope.workspaceId) {
      return false;
    }

    if (scope.agentId && record.agentId !== scope.agentId) {
      return false;
    }

    return true;
  });
}

export async function hydrateToolkitCriticalityOverrides(scope: {
  tenantId: string;
  workspaceId: string;
  agentId?: string;
}): Promise<ToolkitCriticalityOverrideRecord[]> {
  if (!overridePersistenceAdapter) {
    return listToolkitCriticalityOverrides(scope);
  }

  const loaded = await overridePersistenceAdapter.listOverrides(scope);
  for (const record of loaded) {
    overrideRecords.set(
      overrideKey({
        tenantId: record.tenantId,
        workspaceId: record.workspaceId,
        agentId: record.agentId,
        toolkitSlug: record.toolkitSlug
      }),
      {
        ...record,
        level: normalizeLevel(record.level),
        updatedAt: record.updatedAt ?? nowIso()
      }
    );
  }

  return listToolkitCriticalityOverrides(scope);
}

export async function upsertToolkitCriticalityOverride(input: {
  tenantId: string;
  workspaceId: string;
  agentId: string;
  toolkitSlug: string;
  level: ToolkitCriticalityLevel;
  updatedBy?: string;
}): Promise<ToolkitCriticalityOverrideRecord> {
  const record: ToolkitCriticalityOverrideRecord = {
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    agentId: input.agentId,
    toolkitSlug: input.toolkitSlug,
    level: normalizeLevel(input.level),
    updatedAt: nowIso(),
    updatedBy: input.updatedBy
  };

  overrideRecords.set(
    overrideKey({
      tenantId: record.tenantId,
      workspaceId: record.workspaceId,
      agentId: record.agentId,
      toolkitSlug: record.toolkitSlug
    }),
    record
  );

  if (overridePersistenceAdapter) {
    await overridePersistenceAdapter.upsertOverride(record);
  }

  return record;
}

export async function removeToolkitCriticalityOverride(input: {
  tenantId: string;
  workspaceId: string;
  agentId: string;
  toolkitSlug: string;
}): Promise<boolean> {
  const key = overrideKey(input);
  const existed = overrideRecords.delete(key);

  if (overridePersistenceAdapter) {
    await overridePersistenceAdapter.deleteOverride(input);
  }

  return existed;
}

export function effectiveToolkitCriticalityForAgent(input: {
  agentId: string;
  tenantId?: string;
  workspaceId?: string;
}): Record<string, ToolkitCriticalityLevel> {
  const base = {
    ...baseRecordForAgent(input.agentId)
  };

  if (!input.tenantId || !input.workspaceId) {
    return base;
  }

  const overrides = listToolkitCriticalityOverrides({
    tenantId: input.tenantId,
    workspaceId: input.workspaceId,
    agentId: input.agentId
  });
  for (const record of overrides) {
    base[record.toolkitSlug] = record.level;
  }

  return base;
}

function levelForAgentToolkit(
  agentId: string,
  toolkitSlug: string,
  scope?: {
    tenantId?: string;
    workspaceId?: string;
  }
): ToolkitCriticalityLevel {
  const override = resolveOverrideRecord({
    tenantId: scope?.tenantId,
    workspaceId: scope?.workspaceId,
    agentId,
    toolkitSlug
  });
  if (override) {
    return override.level;
  }

  return TOOLKIT_CRITICALITY[agentId]?.[toolkitSlug] ?? low;
}

export function toolkitCriticalityForAgent(
  agentId: string,
  toolkitSlug: string,
  scope?: {
    tenantId?: string;
    workspaceId?: string;
  }
): ToolkitCriticalityLevel {
  return levelForAgentToolkit(agentId, toolkitSlug, scope);
}

export function isAgentCritical(
  agentId: string,
  scope?: {
    tenantId?: string;
    workspaceId?: string;
  }
): boolean {
  const record = effectiveToolkitCriticalityForAgent({
    agentId,
    tenantId: scope?.tenantId,
    workspaceId: scope?.workspaceId
  });
  if (!record) {
    return false;
  }

  return Object.values(record).some((level) => level === 'critical');
}

export function toolkitsAtOrAboveCriticality(input: {
  agentId: string;
  toolkits: string[];
  minimumLevel?: ToolkitCriticalityLevel;
  tenantId?: string;
  workspaceId?: string;
}): string[] {
  const minimum = input.minimumLevel ?? 'high';
  const minimumWeight = PRIORITY_WEIGHT[minimum];

  return Array.from(new Set(input.toolkits.filter(Boolean))).filter((toolkit) => {
    const level = levelForAgentToolkit(input.agentId, toolkit, {
      tenantId: input.tenantId,
      workspaceId: input.workspaceId
    });
    return PRIORITY_WEIGHT[level] >= minimumWeight;
  });
}
