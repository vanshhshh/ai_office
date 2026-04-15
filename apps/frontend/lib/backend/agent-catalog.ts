import { executiveController } from '../../../../services/executive-layer/executive-orchestrator/src/controller';

export type ExecutionType = 'API' | 'Browser' | 'Hybrid';

export type AgentDepartment =
  | 'Executive Intelligence'
  | 'Revenue & Sales'
  | 'Marketing & Growth'
  | 'Product & Development'
  | 'Creative & Brand'
  | 'AI Engineering'
  | 'Operations & Finance'
  | 'Industry Adaptation'
  | 'Governance & Risk'
  | 'Infrastructure Core'
  | 'Intelligence & Evolution'
  | 'Autonomy Control';

export interface MarketplaceAgentMetadata {
  id: string;
  name: string;
  domain: string;
  department: AgentDepartment;
  description: string;
  autonomyLevel: 1 | 2 | 3 | 4;
  capabilities: string[];
  executionType: ExecutionType;
  monthlyBudget: number;
  runCost: number;
  toolkits: string[];
}

const DOMAIN_TO_DEPARTMENT: Record<string, AgentDepartment> = {
  'executive-layer': 'Executive Intelligence',
  'revenue-sales-engine': 'Revenue & Sales',
  'marketing-growth-engine': 'Marketing & Growth',
  'product-development-engine': 'Product & Development',
  'creative-brand-engine': 'Creative & Brand',
  'ai-engineering-core': 'AI Engineering',
  'operations-finance-engine': 'Operations & Finance',
  'industry-adaptation-engine': 'Industry Adaptation',
  'governance-risk-engine': 'Governance & Risk',
  'infrastructure-core': 'Infrastructure Core',
  'intelligence-evolution-core': 'Intelligence & Evolution',
  'autonomy-control-layer': 'Autonomy Control'
};

function titleCaseFromId(id: string): string {
  return id
    .split('-')
    .map((part) => (part.length <= 2 ? part.toUpperCase() : `${part[0]?.toUpperCase()}${part.slice(1)}`))
    .join(' ');
}

function resolveExecutionType(input: { domain: string; toolkits: string[] }): ExecutionType {
  if (input.domain === 'creative-brand-engine' || input.domain === 'product-development-engine') {
    return 'Browser';
  }

  if (input.toolkits.length > 0) {
    return 'Hybrid';
  }

  return 'API';
}

function buildDescription(capabilities: string[]): string {
  const capabilitySummary = capabilities.slice(0, 3).join(', ');
  return `Autonomous service for ${capabilitySummary}${capabilities.length > 3 ? ' and related workflows' : ''}.`;
}

function buildCatalog(): MarketplaceAgentMetadata[] {
  return executiveController.listEnterpriseAgentConfigs().map((item) => {
    const toolkits = item.externalAction?.toolkits ?? [];
    return {
      id: item.id,
      name: titleCaseFromId(item.id),
      domain: item.domain,
      department: DOMAIN_TO_DEPARTMENT[item.domain] ?? 'Infrastructure Core',
      description: buildDescription(item.capabilities),
      autonomyLevel: item.autonomyLevel,
      capabilities: [...item.capabilities],
      executionType: resolveExecutionType({
        domain: item.domain,
        toolkits
      }),
      monthlyBudget: item.monthlyBudget,
      runCost: item.runCost,
      toolkits: [...toolkits]
    };
  });
}

let cachedCatalog: MarketplaceAgentMetadata[] | undefined;

export function listMarketplaceAgentCatalog(): MarketplaceAgentMetadata[] {
  if (!cachedCatalog) {
    cachedCatalog = buildCatalog();
  }

  return cachedCatalog.map((agent) => ({
    ...agent,
    capabilities: [...agent.capabilities],
    toolkits: [...agent.toolkits]
  }));
}

export function findMarketplaceAgent(agentId: string): MarketplaceAgentMetadata | undefined {
  return listMarketplaceAgentCatalog().find((agent) => agent.id === agentId);
}

