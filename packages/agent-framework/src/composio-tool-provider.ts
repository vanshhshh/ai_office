import {
  executeToolForTenant,
  findActiveConnectionByToolkit,
  loadToolsForTenant,
  type ToolExecutionResult
} from '../../composio-integration/src';
import { requiredToolkitsForEngine } from './autonomy-levels';

export interface ComposioToolContextRequest {
  tenantId: string;
  workspaceId: string;
  agentId?: string;
  toolkits?: string[];
  allowedTools?: string[];
}

export interface ComposioToolContext {
  tenantId: string;
  workspaceId: string;
  toolkits: string[];
  tools: unknown[];
  loadedAt: string;
}

export interface ComposioToolExecutionRequest {
  tenantId: string;
  workspaceId: string;
  toolSlug: string;
  arguments: Record<string, unknown>;
  connectedAccountId?: string;
  version?: string;
  actionType?: string;
  toolkitSlug?: string;
  objectiveId?: string;
  goalId?: string;
  engineId?: string;
  agentId?: string;
  priority?: 'critical' | 'high' | 'normal' | 'low';
  executionMode?: 'real';
  source?: 'external_action';
  traceId?: string;
}

export interface ComposioToolExecutionResult extends ToolExecutionResult {
  provider: 'composio';
  toolSlug: string;
}

export interface ExternalToolProvider {
  inferToolkits(agentId: string): string[];
  getTools(request: ComposioToolContextRequest): Promise<ComposioToolContext>;
  execute(request: ComposioToolExecutionRequest): Promise<ComposioToolExecutionResult>;
}

const AGENT_TOOLKIT_HINTS: Record<string, string[]> = {
  'fullstack-dev': ['github', 'linear', 'jira', 'vercel', 'netlify', 'supabase'],
  'devops-reliability': ['github', 'vercel', 'netlify', 'slack', 'microsoft_teams'],
  'performance-security': ['vercel', 'netlify', 'slack', 'microsoft_teams'],
  'ai-engineering': ['github', 'notion'],
  'design-ux': ['figma', 'notion'],
  'multimedia-creation': ['google_drive', 'notion'],
  'brand-identity': ['notion'],
  'business-operations': ['asana', 'clickup', 'slack', 'microsoft_teams'],
  'hr-talent': ['bamboohr', 'ashby', 'slack', 'microsoft_teams'],
  'supply-chain': ['shopify', 'google_sheets', 'airtable', 'supabase', 'quickbooks', 'xero'],
  'trade-logistics': ['shippo', 'easypost', 'slack', 'microsoft_teams'],
  'hospitality-management': ['cloudbeds', 'google_calendar', 'calendly']
};

export function inferToolkitsForAgent(agentId: string): string[] {
  const required = requiredToolkitsForEngine(agentId);
  const hinted = AGENT_TOOLKIT_HINTS[agentId] ?? [];
  const merged = [...required, ...hinted];
  return Array.from(new Set(merged));
}

class ComposioToolProvider implements ExternalToolProvider {
  inferToolkits(agentId: string): string[] {
    return inferToolkitsForAgent(agentId);
  }

  async getTools(request: ComposioToolContextRequest): Promise<ComposioToolContext> {
    const requestedToolkits =
      request.toolkits && request.toolkits.length > 0
        ? request.toolkits
        : request.agentId
          ? inferToolkitsForAgent(request.agentId)
          : [];
    if (requestedToolkits.length === 0) {
      return {
        tenantId: request.tenantId,
        workspaceId: request.workspaceId,
        toolkits: [],
        tools: [],
        loadedAt: new Date().toISOString()
      };
    }

    const activeToolkits: string[] = [];
    for (const toolkit of requestedToolkits) {
      const hasConnection = await findActiveConnectionByToolkit({
        tenantId: request.tenantId,
        workspaceId: request.workspaceId,
        toolkitSlug: toolkit
      })
        .then((connection) => Boolean(connection))
        .catch(() => false);
      if (hasConnection) {
        activeToolkits.push(toolkit);
      }
    }

    if (activeToolkits.length === 0) {
      return {
        tenantId: request.tenantId,
        workspaceId: request.workspaceId,
        toolkits: requestedToolkits,
        tools: [],
        loadedAt: new Date().toISOString()
      };
    }

    const loaded = await loadToolsForTenant({
      tenantId: request.tenantId,
      workspaceId: request.workspaceId,
      toolkits: activeToolkits,
      allowedTools: request.allowedTools
    });
    return {
      tenantId: request.tenantId,
      workspaceId: request.workspaceId,
      toolkits: activeToolkits,
      tools: loaded.tools,
      loadedAt: loaded.loadedAt
    };
  }

  async execute(
    request: ComposioToolExecutionRequest
  ): Promise<ComposioToolExecutionResult> {
    const result = await executeToolForTenant({
      tenantId: request.tenantId,
      workspaceId: request.workspaceId,
      toolSlug: request.toolSlug,
      arguments: request.arguments,
      connectedAccountId: request.connectedAccountId,
      version: request.version,
      dangerouslySkipVersionCheck: true,
      actionType: request.actionType,
      toolkitSlug: request.toolkitSlug,
      objectiveId: request.objectiveId,
      goalId: request.goalId,
      engineId: request.engineId,
      agentId: request.agentId,
      priority: request.priority,
      executionMode: request.executionMode,
      source: request.source,
      traceId: request.traceId
    });
    return {
      ...result,
      provider: 'composio',
      toolSlug: request.toolSlug
    };
  }
}

export function createComposioToolProvider(): ExternalToolProvider {
  return new ComposioToolProvider();
}
