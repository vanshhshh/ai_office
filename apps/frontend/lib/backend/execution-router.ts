import type { TenantScope } from '../../../../packages/persistence-backplane/src/types';
import { integrationsCoreController } from '../../../../services/integrations-core/src/controller';
import { executiveController } from '../../../../services/executive-layer/executive-orchestrator/src/controller';
import { universalIntelligenceController } from '../../../../services/executive-layer/universal-intelligence/src/controller';
import {
  leadIntelligenceController,
  runLeadPipelineReal
} from '../../../../services/revenue-sales-engine/lead-intelligence/src/controller';
import {
  outreachController,
  runOutreachPipelineReal
} from '../../../../services/revenue-sales-engine/outreach-communication/src/controller';
import {
  salesExecutionController,
  runSalesExecutionReal
} from '../../../../services/revenue-sales-engine/sales-execution/src/controller';
import {
  contentController,
  runContentPipelineReal
} from '../../../../services/marketing-growth-engine/content-social/src/controller';
import {
  paidAdsController,
  runPaidAdsCycleReal
} from '../../../../services/marketing-growth-engine/paid-ads/src/controller';
import { seoController } from '../../../../services/marketing-growth-engine/seo-optimization/src/controller';
import { fullstackDevController } from '../../../../services/product-development-engine/fullstack-dev/src/controller';
import { devopsReliabilityController } from '../../../../services/product-development-engine/devops-reliability/src/controller';
import { performanceSecurityController } from '../../../../services/product-development-engine/performance-security/src/controller';
import { designUxController } from '../../../../services/creative-brand-engine/design-ux/src/controller';
import { multimediaCreationController } from '../../../../services/creative-brand-engine/multimedia-creation/src/controller';
import { brandIdentityController } from '../../../../services/creative-brand-engine/brand-identity/src/controller';
import { aiEngineeringController } from '../../../../services/ai-engineering-core/ai-engineering/src/controller';
import { promptIntelligenceController } from '../../../../services/ai-engineering-core/prompt-intelligence/src/controller';
import { orchestratorController } from '../../../../services/ai-engineering-core/multi-agent-orchestrator/src/controller';
import { businessOperationsController } from '../../../../services/operations-finance-engine/business-operations/src/controller';
import { financeBillingController } from '../../../../services/operations-finance-engine/finance-billing/src/controller';
import { supplyChainController } from '../../../../services/operations-finance-engine/supply-chain/src/controller';
import { hrTalentController } from '../../../../services/operations-finance-engine/hr-talent/src/controller';
import { healthcareOperationsController } from '../../../../services/industry-adaptation-engine/healthcare-operations/src/controller';
import { insuranceIntelligenceController } from '../../../../services/industry-adaptation-engine/insurance-intelligence/src/controller';
import { tradeLogisticsController } from '../../../../services/industry-adaptation-engine/trade-logistics/src/controller';
import { hospitalityManagementController } from '../../../../services/industry-adaptation-engine/hospitality-management/src/controller';
import { complianceLegalController } from '../../../../services/governance-risk-engine/compliance-legal/src/controller';
import { securityZeroTrustController } from '../../../../services/governance-risk-engine/security-zero-trust/src/controller';
import { auditRiskController } from '../../../../services/governance-risk-engine/audit-risk-intelligence/src/controller';
import { infrastructureManagementController } from '../../../../services/infrastructure-core/infrastructure-management/src/controller';
import { serviceSupportController } from '../../../../services/infrastructure-core/service-support/src/controller';
import { performanceEvaluationController } from '../../../../services/intelligence-evolution-core/performance-evaluation/src/controller';
import { knowledgeGraphController } from '../../../../services/intelligence-evolution-core/knowledge-graph/src/controller';
import { reputationMonitoringController } from '../../../../services/intelligence-evolution-core/reputation-monitoring/src/controller';
import { simulationWarEngineController } from '../../../../services/intelligence-evolution-core/simulation-war-engine/src/controller';
import { autonomousResearchController } from '../../../../services/intelligence-evolution-core/autonomous-research/src/controller';
import { goalController } from '../../../../services/autonomy-control-layer/goal-objective-engine/src/controller';
import { budgetController } from '../../../../services/autonomy-control-layer/budget-governor/src/controller';
import { oversightController } from '../../../../services/autonomy-control-layer/human-oversight-console/src/controller';

export interface AgentExecutionRunInput {
  scope: TenantScope;
  agentId: string;
  objectiveId: string;
  prompt: string;
}

export interface AgentExecutionRunResult {
  status: 'completed';
  progressPct: number;
  spentBudget: number;
  resultPayload: unknown;
  logs: string[];
}

export class AgentExecutionError extends Error {
  readonly logs: string[];
  readonly resultPayload?: unknown;
  readonly spentBudget?: number;

  constructor(
    message: string,
    options?: {
      logs?: string[];
      resultPayload?: unknown;
      spentBudget?: number;
    }
  ) {
    super(message);
    this.name = 'AgentExecutionError';
    this.logs = options?.logs ?? [];
    this.resultPayload = options?.resultPayload;
    this.spentBudget = options?.spentBudget;
  }
}

const ROUTED_AGENT_IDS = new Set<string>([
  'executive-orchestrator',
  'universal-intelligence',
  'lead-intelligence',
  'outreach-communication',
  'sales-execution',
  'content-social',
  'paid-ads',
  'seo-optimization',
  'fullstack-dev',
  'devops-reliability',
  'performance-security',
  'design-ux',
  'multimedia-creation',
  'brand-identity',
  'ai-engineering',
  'prompt-intelligence',
  'multi-agent-orchestrator',
  'business-operations',
  'finance-billing',
  'supply-chain',
  'hr-talent',
  'healthcare-operations',
  'insurance-intelligence',
  'trade-logistics',
  'hospitality-management',
  'compliance-legal',
  'security-zero-trust',
  'audit-risk-intelligence',
  'infrastructure-management',
  'service-support',
  'performance-evaluation',
  'knowledge-graph',
  'reputation-monitoring',
  'simulation-war-engine',
  'autonomous-research',
  'goal-objective-engine',
  'budget-governor',
  'human-oversight-console'
]);

interface RouteContext extends AgentExecutionRunInput {
  connectedAccountByToolkit: Record<string, string>;
}

function nowIso(): string {
  return new Date().toISOString();
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function promptLabel(prompt: string, fallback: string): string {
  const normalized = prompt.replace(/\s+/g, ' ').trim();
  if (!normalized) {
    return fallback;
  }

  return normalized.slice(0, 72);
}

function isoDatePlusDays(daysFromNow: number): string {
  const date = new Date();
  date.setDate(date.getDate() + daysFromNow);
  return date.toISOString().slice(0, 10);
}

function extractSpentBudget(payload: unknown): number {
  const spendKeys = new Set(['spentBudget', 'totalSpend', 'totalCommittedSpend', 'spent']);
  let best = 0;

  const visit = (value: unknown, depth: number): void => {
    if (depth > 5 || value === null || value === undefined) {
      return;
    }

    if (Array.isArray(value)) {
      for (const entry of value) {
        visit(entry, depth + 1);
      }
      return;
    }

    if (typeof value !== 'object') {
      return;
    }

    for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
      if (typeof child === 'number' && spendKeys.has(key)) {
        best = Math.max(best, child);
      }
      visit(child, depth + 1);
    }
  };

  visit(payload, 0);
  return Number(best.toFixed(2));
}

function extractExecutedSteps(payload: unknown): number {
  if (!payload || typeof payload !== 'object') {
    return 1;
  }

  const record = payload as Record<string, unknown>;
  if (typeof record.executedSteps === 'number') {
    return Math.max(1, Math.floor(record.executedSteps));
  }

  if (typeof record.attempted === 'number') {
    return Math.max(1, Math.floor(record.attempted));
  }

  if (Array.isArray(record.actions)) {
    return Math.max(1, record.actions.length);
  }

  return 1;
}

function summarizeActionLogs(payload: unknown): string[] {
  if (!payload || typeof payload !== 'object') {
    return [];
  }

  const actions = (payload as Record<string, unknown>).actions;
  if (!Array.isArray(actions) || actions.length === 0) {
    return [];
  }

  return actions.slice(0, 12).map((action, index) => {
    const value = action as Record<string, unknown>;
    const actionLabel =
      (typeof value.actionType === 'string' && value.actionType) ||
      (typeof value.action === 'string' && value.action) ||
      (typeof value.toolSlug === 'string' && value.toolSlug) ||
      `action-${index + 1}`;
    const status =
      typeof value.successful === 'boolean'
        ? value.successful
          ? 'ok'
          : 'failed'
        : 'ok';
    return `${nowIso()} step=${index + 1} action=${actionLabel} status=${status}`;
  });
}

function attachLogs(payload: unknown, logs: string[]): unknown {
  const normalizedLogs = logs.filter((entry) => typeof entry === 'string' && entry.length > 0);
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
    const existing = (payload as Record<string, unknown>).logs;
    const existingLogs = Array.isArray(existing)
      ? existing.filter((entry): entry is string => typeof entry === 'string')
      : [];

    return {
      ...(payload as Record<string, unknown>),
      logs: dedupe([...existingLogs, ...normalizedLogs]).slice(-200)
    };
  }

  return {
    payload,
    logs: dedupe(normalizedLogs)
  };
}

async function resolveConnectedAccountByToolkit(
  scope: TenantScope,
  logs: string[]
): Promise<Record<string, string>> {
  try {
    const connections = await integrationsCoreController.myConnections({
      tenantId: scope.tenantId,
      workspaceId: scope.workspaceId
    });
    const map: Record<string, string> = {};

    if (Array.isArray(connections)) {
      for (const connection of connections) {
        const toolkitSlug =
          typeof connection.toolkitSlug === 'string' ? connection.toolkitSlug : undefined;
        const connectionId =
          typeof connection.connectionId === 'string' ? connection.connectionId : undefined;
        const status = typeof connection.status === 'string' ? connection.status : undefined;
        if (!toolkitSlug || !connectionId) {
          continue;
        }
        if (status && status !== 'ACTIVE') {
          continue;
        }
        map[toolkitSlug] = connectionId;
      }
    }


    logs.push(`${nowIso()} connections-loaded total=${Object.keys(map).length}`);
    return map;
  } catch (error) {
    logs.push(`${nowIso()} connections-unavailable reason=${errorMessage(error)}`);
    return {};
  }
}

export function hasAgentCapabilityRoute(agentId: string): boolean {
  return ROUTED_AGENT_IDS.has(agentId);
}

export async function executeAgentCapabilityRun(
  input: AgentExecutionRunInput
): Promise<AgentExecutionRunResult> {
  const startedAt = Date.now();
  const logs: string[] = [
    `${nowIso()} job-start objective=${input.objectiveId} agent=${input.agentId}`
  ];

  try {
    const connectedAccountByToolkit = await resolveConnectedAccountByToolkit(input.scope, logs);
    const payload = await runAgentCapability({
      ...input,
      connectedAccountByToolkit
    });
    logs.push(...summarizeActionLogs(payload));

    const executedSteps = extractExecutedSteps(payload);
    const spentBudget = extractSpentBudget(payload);
    logs.push(
      `${nowIso()} job-complete steps=${executedSteps} budget=${spentBudget} durationMs=${
        Date.now() - startedAt
      }`
    );

    return {
      status: 'completed',
      progressPct: 100,
      spentBudget,
      resultPayload: attachLogs(payload, logs),
      logs
    };
  } catch (error) {
    const message = errorMessage(error);
    logs.push(`${nowIso()} job-failed reason=${message} durationMs=${Date.now() - startedAt}`);
    throw new AgentExecutionError(message, {
      logs
    });
  }
}

async function runAgentCapability(context: RouteContext): Promise<unknown> {
  const tenantId = context.scope.tenantId;
  const workspaceId = context.scope.workspaceId;
  const objectiveId = context.objectiveId;
  const prompt = context.prompt;
  const connectedAccountByToolkit = context.connectedAccountByToolkit;
  const headline = promptLabel(prompt, 'Autonomous execution');

  switch (context.agentId) {
    case 'executive-orchestrator': {
      const registered = executiveController.registerEnterpriseAgents({
        tenantId,
        workspaceId
      });
      const catalog = executiveController.listEnterpriseAgentConfigs();
      return {
        successful: true,
        objectiveId,
        prompt: headline,
        registeredAgents: registered.length,
        catalogSize: catalog.length,
        sampleAgents: registered.slice(0, 5).map((item) => item.id)
      };
    }

    case 'universal-intelligence':
      return universalIntelligenceController.runUniversalIntelligence({
        query: prompt,
        context: [`Objective ${objectiveId}`, 'Execution console capability check'],
        constraints: {
          budgetLimit: 5_000
        }
      });

    case 'lead-intelligence':
      return runLeadPipelineReal({
        tenantId,
        workspaceId,
        objectiveId,
        sources: [
          { source: 'paid_ads', volume: 4, industry: 'SaaS', geography: 'US' },
          { source: 'seo', volume: 4, industry: 'AI', geography: 'US' }
        ],
        icp: {
          targetIndustries: ['SaaS', 'AI'],
          buyerRoles: ['Founder', 'VP Growth', 'Head of Marketing'],
          minEmployees: 10,
          maxEmployees: 700
        },
        qualificationThreshold: 70,
        maxActionsPerRun: 2,
        connectedAccountByToolkit
      });

    case 'outreach-communication':
      return runOutreachPipelineReal({
        tenantId,
        workspaceId,
        objectiveId,
        leads: [
          {
            leadId: 'lead-1',
            email: 'alpha@example.com',
            score: 86,
            company: 'Alpha Labs',
            role: 'Founder'
          },
          {
            leadId: 'lead-2',
            email: 'bravo@example.com',
            score: 79,
            company: 'Bravo Systems',
            role: 'VP Growth'
          }
        ],
        channels: ['email', 'linkedin'],
        maxTouches: 2,
        maxActionsPerRun: 2,
        connectedAccountByToolkit
      });

    case 'sales-execution':
      return runSalesExecutionReal({
        tenantId,
        workspaceId,
        objectiveId,
        responses: [
          {
            leadId: 'lead-1',
            opened: true,
            replied: true,
            meetingBooked: true,
            channel: 'email'
          },
          {
            leadId: 'lead-2',
            opened: true,
            replied: true,
            meetingBooked: false,
            channel: 'linkedin'
          }
        ],
        baseDealValue: 45_000,
        maxActionsPerRun: 2,
        connectedAccountByToolkit
      });

    case 'content-social':
      return runContentPipelineReal({
        tenantId,
        workspaceId,
        objectiveId,
        campaignName: headline,
        themes: [
          {
            title: 'Pipeline Conversion Lift',
            audience: 'B2B founders',
            painPoint: 'stalled lead velocity',
            offer: 'execution-ready growth blueprint'
          }
        ],
        channels: ['linkedin', 'instagram', 'email'],
        variantsPerTheme: 1,
        topN: 3,
        maxActionsPerRun: 2,
        connectedAccountByToolkit
      });

    case 'paid-ads':
      return runPaidAdsCycleReal({
        tenantId,
        workspaceId,
        objectiveId,
        campaign: {
          name: `${headline} - Paid`,
          totalBudget: 60_000,
          objective: 'lead_generation',
          creativeQuality: 1.12,
          landingPageConversionRate: 0.06,
          averageDealValue: 48_000
        },
        maxChannelsPerRun: 2,
        connectedAccountByToolkit
      });

    case 'seo-optimization':
      return seoController.runSeoOptimizationReal({
        tenantId,
        workspaceId,
        objectiveId,
        topic: headline,
        market: 'United States',
        monthlyContentPieces: 4,
        domainAuthority: 42,
        conversionRate: 0.04,
        connectedAccountByToolkit
      });

    case 'fullstack-dev':
      return fullstackDevController.executeFullstackAutonomyReal({
        tenantId,
        workspaceId,
        objectiveId,
        repositoryName: 'execution-console-autonomy',
        features: [
          {
            id: 'feat-api',
            name: 'Capability API routing',
            component: 'api',
            storyPoints: 5,
            priority: 9,
            securityCritical: true
          },
          {
            id: 'feat-ui',
            name: 'Execution output viewer',
            component: 'frontend',
            storyPoints: 3,
            priority: 8,
            securityCritical: false
          }
        ],
        capacity: 10,
        maxActionsPerRun: 3,
        connectedAccountByToolkit
      });

    case 'devops-reliability':
      return devopsReliabilityController.runReliabilityAutomationReal({
        tenantId,
        workspaceId,
        objectiveId,
        releaseArtifacts: [
          {
            artifactId: 'artifact-api',
            serviceName: 'integrations-api',
            version: '1.0.4',
            canaryPct: 15
          }
        ],
        sloTargets: [
          {
            serviceName: 'integrations-api',
            availabilityTarget: 99.8,
            latencyP95TargetMs: 450
          }
        ],
        sloMetrics: [
          {
            serviceName: 'integrations-api',
            availability: 99.72,
            latencyP95Ms: 420,
            errorRate: 0.012
          }
        ],
        repository: 'execution-console-autonomy',
        workflowId: 'deploy-preview',
        deploymentId: 'deployment-42',
        connectedAccountByToolkit
      });

    case 'performance-security':
      return performanceSecurityController.runPerformanceGuardReal({
        tenantId,
        workspaceId,
        objectiveId,
        vitals: {
          lcpMs: 2100,
          cls: 0.07,
          inpMs: 160,
          ttfbMs: 520
        },
        findings: [
          {
            id: 'finding-1',
            severity: 'medium',
            category: 'dependency',
            description: 'Dependency update required'
          },
          {
            id: 'finding-2',
            severity: 'low',
            category: 'configuration',
            description: 'CSP rule can be tightened'
          }
        ],
        siteId: 'execution-console',
        connectedAccountByToolkit
      });

    case 'design-ux':
      return designUxController.publishDesignOpsReal({
        tenantId,
        workspaceId,
        objectiveId,
        screens: [
          {
            id: 'screen-dashboard',
            name: 'Control Plane Dashboard',
            objective: 'surface cross-agent execution state',
            complexity: 'medium'
          },
          {
            id: 'screen-output',
            name: 'Agent Output Drawer',
            objective: 'render payload and logs quickly',
            complexity: 'low'
          }
        ],
        visualDirection: 'enterprise',
        hasUserResearch: true,
        hasAccessibilityAudit: true,
        connectedAccountByToolkit
      });

    case 'multimedia-creation':
      return multimediaCreationController.publishMultimediaAssetsReal({
        tenantId,
        workspaceId,
        objectiveId,
        briefs: [
          {
            id: 'asset-hero',
            type: 'image',
            objective: 'announce capability execution rollout',
            priority: 8,
            durationSec: 15
          }
        ],
        maxAssetsPerRun: 1,
        connectedAccountByToolkit
      });

    case 'brand-identity': {
      const blueprint = brandIdentityController.createBrandBlueprint({
        brandName: 'Execution Console',
        audience: 'Operations leaders',
        differentiator: 'auditable autonomous execution'
      });
      return brandIdentityController.auditBrandIdentityReal({
        tenantId,
        workspaceId,
        objectiveId,
        blueprint,
        assets: [
          {
            id: 'copy-1',
            title: 'Product positioning',
            body: 'Execution Console delivers clear, confident, practical visibility into agent outcomes.'
          }
        ],
        connectedAccountByToolkit
      });
    }

    case 'ai-engineering':
      return aiEngineeringController.planAiEngineeringProjectReal({
        tenantId,
        workspaceId,
        objectiveId,
        request: {
          name: 'Agent Output Intelligence',
          projectType: 'rag',
          monthlyUsers: 1800,
          dataVolumeGb: 240,
          latencyTargetMs: 380,
          complianceLevel: 'medium',
          budgetPerMonth: 280_000
        },
        connectedAccountByToolkit
      });

    case 'prompt-intelligence':
      return promptIntelligenceController.runPromptOptimizationCycle({
        caseId: objectiveId,
        objective: headline,
        systemPrompt: 'You are an enterprise-safe autonomous planning model.',
        userPrompt: prompt,
        contextDocs: ['Workspace governance policy', 'Budget and audit constraints']
      });

    case 'multi-agent-orchestrator':
      return orchestratorController.orchestrateObjective({
        objectiveId,
        objective: prompt,
        requiredCapability: 'analysis',
        maxBudget: 8_000,
        candidates: [
          {
            id: 'universal-intelligence',
            capabilities: ['analysis', 'research'],
            autonomyLevel: 3,
            confidence: 0.88,
            currentLoad: 0.25,
            estimatedCost: 1_200,
            enabled: true
          },
          {
            id: 'lead-intelligence',
            capabilities: ['lead_generation', 'analysis'],
            autonomyLevel: 3,
            confidence: 0.79,
            currentLoad: 0.4,
            estimatedCost: 1_050,
            enabled: true
          }
        ]
      });

    case 'business-operations': {
      const template = businessOperationsController.registerSopTemplate({
        name: 'Execution Console SOP',
        steps: [
          {
            id: 'step-intake',
            name: 'Intake request',
            owner: 'ops',
            requiresApproval: false,
            status: 'pending'
          },
          {
            id: 'step-review',
            name: 'Review output artifacts',
            owner: 'governance',
            requiresApproval: true,
            status: 'pending'
          }
        ]
      });
      return businessOperationsController.executeSopWorkflowReal({
        tenantId,
        workspaceId,
        objectiveId,
        templateId: template.id,
        objective: headline,
        approvals: {
          'step-review': true
        },
        connectedAccountByToolkit
      });
    }

    case 'finance-billing':
      return financeBillingController.createAndProcessInvoiceReal({
        tenantId,
        workspaceId,
        objectiveId,
        clientId: 'client-execution-console',
        amount: 9_500,
        dueDate: isoDatePlusDays(14),
        autoPay: false,
        connectedStripeAccountId: connectedAccountByToolkit.stripe
      });

    case 'supply-chain':
      return supplyChainController.syncSupplyChainReal({
        tenantId,
        workspaceId,
        objectiveId,
        items: [
          {
            sku: 'sku-1',
            name: 'AI Notebook',
            currentStock: 12,
            reorderPoint: 20,
            leadTimeDays: 8,
            monthlyDemand: 30
          }
        ],
        vendors: [
          {
            vendorId: 'vendor-1',
            name: 'Global Source',
            unitCost: 180,
            reliabilityScore: 86,
            leadTimeDays: 7
          },
          {
            vendorId: 'vendor-2',
            name: 'Rapid Supplies',
            unitCost: 192,
            reliabilityScore: 90,
            leadTimeDays: 5
          }
        ],
        connectedAccountByToolkit
      });

    case 'hr-talent':
      return hrTalentController.runTalentOpsReal({
        tenantId,
        workspaceId,
        objectiveId,
        candidates: [
          {
            id: 'cand-1',
            name: 'Alex Johnson',
            role: 'AI Engineer',
            experienceYears: 6,
            interviewScore: 88,
            skillMatchScore: 84,
            culturalFitScore: 82
          },
          {
            id: 'cand-2',
            name: 'Jordan Kim',
            role: 'AI Engineer',
            experienceYears: 4,
            interviewScore: 79,
            skillMatchScore: 80,
            culturalFitScore: 77
          }
        ],
        pulses: [
          {
            employeeId: 'emp-1',
            engagementScore: 74,
            workloadScore: 64,
            managerSupportScore: 80
          }
        ],
        roleToHire: 'AI Engineer',
        location: 'Remote-US',
        connectedAccountByToolkit
      });

    case 'healthcare-operations':
      return healthcareOperationsController.runHealthcareOperationsReal({
        tenantId,
        workspaceId,
        objectiveId,
        requests: [
          {
            patientId: 'patient-1',
            urgency: 'high',
            specialty: 'cardiology',
            preferredDay: isoDatePlusDays(2)
          }
        ],
        slots: [
          {
            slotId: 'slot-1',
            specialty: 'cardiology',
            day: isoDatePlusDays(2),
            capacity: 3
          }
        ],
        connectedAccountByToolkit
      });

    case 'insurance-intelligence':
      return insuranceIntelligenceController.runInsuranceIntelligenceReal({
        tenantId,
        workspaceId,
        objectiveId,
        applications: [
          {
            applicationId: 'app-1',
            applicantAge: 39,
            annualIncome: 120_000,
            claimHistoryCount: 1,
            requestedCoverage: 500_000
          }
        ],
        claims: [
          {
            claimId: 'claim-1',
            policyId: 'policy-1',
            claimAmount: 18_000,
            incidentType: 'accident',
            evidenceScore: 82
          }
        ],
        connectedAccountByToolkit
      });

    case 'trade-logistics':
      return tradeLogisticsController.executeLogisticsReal({
        tenantId,
        workspaceId,
        objectiveId,
        shipments: [
          {
            shipmentId: 'shipment-1',
            route: 'US-NY -> IN-MUM',
            weightKg: 280,
            priority: 'expedited'
          }
        ],
        quotes: [
          {
            vendorId: 'vendor-a',
            transitDays: 5,
            quoteCost: 2_400,
            reliabilityScore: 88
          },
          {
            vendorId: 'vendor-b',
            transitDays: 7,
            quoteCost: 1_950,
            reliabilityScore: 78
          }
        ],
        connectedAccountByToolkit
      });

    case 'hospitality-management':
      return hospitalityManagementController.executeHospitalityReservationsReal({
        tenantId,
        workspaceId,
        objectiveId,
        baseRate: 8_200,
        forecast: [
          {
            day: isoDatePlusDays(1),
            occupancyPct: 76,
            eventsMultiplier: 1.08
          },
          {
            day: isoDatePlusDays(2),
            occupancyPct: 68,
            eventsMultiplier: 1.0
          }
        ],
        guests: [
          {
            guestId: 'guest-1',
            stayType: 'business',
            satisfactionScore: 79
          },
          {
            guestId: 'guest-2',
            stayType: 'leisure',
            satisfactionScore: 88
          }
        ],
        roomCount: 24,
        connectedAccountByToolkit
      });

    case 'compliance-legal': {
      const rule = complianceLegalController.registerPolicyRule({
        name: 'High Spend Legal Approval',
        action: 'vendor_payment',
        maxAmount: 50_000,
        requiresLegalApproval: true,
        severity: 'high',
        enabled: true
      });
      const decision = complianceLegalController.evaluateCompliance({
        actor: 'execution-console',
        action: 'vendor_payment',
        amount: 62_000,
        dataClassification: 'confidential',
        hasLegalApproval: false
      });
      return {
        rule,
        decision
      };
    }

    case 'security-zero-trust': {
      const assignment = securityZeroTrustController.assignRoles({
        tenantId,
        userId: 'agent-runner',
        roles: ['operator', 'reviewer']
      });
      const access = securityZeroTrustController.evaluateAccess({
        actorId: 'agent-runner',
        role: 'operator',
        tenantId,
        workspaceId,
        resource: 'execution_jobs',
        action: 'write',
        dataClassification: 'internal',
        mfaVerified: true,
        deviceTrusted: true
      });
      const incident = securityZeroTrustController.assessSecurityEvents([
        {
          eventId: 'sec-event-1',
          actorId: 'agent-runner',
          type: 'unusual_access',
          severity: 'medium',
          timestamp: nowIso()
        }
      ]);

      return {
        assignment,
        access,
        incident
      };
    }

    case 'audit-risk-intelligence': {
      await auditRiskController.recordAuditEvent({
        objectiveId,
        engineId: context.agentId,
        tenantId,
        workspaceId,
        agentId: context.agentId,
        action: 'execution_router_real_run',
        status: 'success',
        riskImpact: 3
      });
      const risk = auditRiskController.assessObjectiveRisk(objectiveId, {
        tenantId,
        workspaceId,
        agentId: context.agentId
      });
      const chainHealthy = auditRiskController.verifyImmutableAuditChain({
        tenantId,
        workspaceId,
        agentId: context.agentId
      });
      return {
        risk,
        chainHealthy,
        recentEvents: auditRiskController.listAuditEvents(objectiveId, {
          tenantId,
          workspaceId,
          agentId: context.agentId
        }).slice(-5)
      };
    }

    case 'infrastructure-management': {
      const telemetry = [
        {
          serviceName: 'integrations-api',
          cpuPct: 72,
          memoryPct: 68,
          errorRate: 0.011,
          latencyP95Ms: 430,
          availabilityPct: 99.82
        },
        {
          serviceName: 'execution-worker',
          cpuPct: 38,
          memoryPct: 44,
          errorRate: 0.004,
          latencyP95Ms: 210,
          availabilityPct: 99.94
        }
      ];
      return {
        actions: infrastructureManagementController.generateInfraActions(telemetry),
        apiHealth: infrastructureManagementController.summarizeApiHealth(telemetry),
        backupRisk: infrastructureManagementController.assessBackupRisk([
          {
            system: 'postgres-primary',
            lastBackupHoursAgo: 6,
            verifiedRestore: true
          }
        ])
      };
    }

    case 'service-support': {
      const routed = serviceSupportController.routeTickets([
        {
          ticketId: 'ticket-1',
          source: 'chat',
          category: 'technical',
          severity: 'high',
          customerTier: 'enterprise'
        },
        {
          ticketId: 'ticket-2',
          source: 'email',
          category: 'billing',
          severity: 'medium',
          customerTier: 'premium'
        }
      ]);
      const summary = serviceSupportController.summarizeSupport(routed);
      return {
        routed,
        summary,
        pressure: serviceSupportController.detectSupportPressure(summary)
      };
    }

    case 'performance-evaluation': {
      const evaluations = performanceEvaluationController.evaluateEngines([
        {
          engineId: 'lead-intelligence',
          kpiScore: 82,
          reliabilityScore: 86,
          costEfficiencyScore: 78,
          failureRatePct: 2
        },
        {
          engineId: 'content-social',
          kpiScore: 74,
          reliabilityScore: 79,
          costEfficiencyScore: 81,
          failureRatePct: 3
        }
      ]);
      const regressions = performanceEvaluationController.detectRegressions(evaluations, {
        'lead-intelligence': 88,
        'content-social': 83
      });
      return {
        evaluations,
        regressions,
        recommendations: performanceEvaluationController.generateOptimizationRecommendations(
          evaluations,
          regressions
        ),
        portfolioScore: performanceEvaluationController.portfolioScore(evaluations)
      };
    }

    case 'knowledge-graph': {
      const decision = knowledgeGraphController.recordDecision({
        objectiveId,
        engineId: context.agentId,
        tenantId,
        workspaceId,
        agentId: context.agentId,
        summary: headline,
        estimatedCost: 0
      });
      const outcome = knowledgeGraphController.recordOutcome({
        decisionId: decision.id,
        objectiveId,
        tenantId,
        workspaceId,
        agentId: context.agentId,
        success: true,
        kpiDelta: 2,
        note: 'execution_router_validation'
      });
      const relation = knowledgeGraphController.linkEntities(
        objectiveId,
        decision.id,
        'generated_by',
        {
          tenantId,
          workspaceId,
          agentId: context.agentId
        }
      );
      return {
        decision,
        outcome,
        relation,
        timeline: knowledgeGraphController.getObjectiveTimeline(objectiveId)
      };
    }

    case 'reputation-monitoring':
      return reputationMonitoringController.runReputationMonitoringReal({
        tenantId,
        workspaceId,
        objectiveId,
        mentions: [
          {
            id: 'mention-1',
            source: 'social',
            sentiment: 0.4,
            reach: 28_000,
            topic: 'execution console',
            timestamp: nowIso()
          },
          {
            id: 'mention-2',
            source: 'news',
            sentiment: -0.2,
            reach: 11_000,
            topic: 'agent governance',
            timestamp: nowIso()
          }
        ],
        signals: [
          {
            competitor: 'Competitor-X',
            momentum: 63,
            category: 'automation'
          }
        ],
        connectedAccountByToolkit
      });

    case 'simulation-war-engine':
      return simulationWarEngineController.runSimulationWarEngineReal({
        tenantId,
        workspaceId,
        objectiveId,
        assumption: {
          name: 'Q2 aggressive growth',
          marketGrowthPct: 16,
          competitivePressure: 58,
          regulatoryDrag: 24
        },
        strategies: [
          {
            id: 'strategy-1',
            name: 'Defend core market',
            aggressiveness: 42,
            innovationBias: 54,
            costIntensity: 48
          },
          {
            id: 'strategy-2',
            name: 'Expand with new channels',
            aggressiveness: 68,
            innovationBias: 72,
            costIntensity: 62
          }
        ],
        riskTolerance: 'medium',
        connectedAccountByToolkit
      });

    case 'autonomous-research':
      return autonomousResearchController.runAutonomousResearchReal({
        tenantId,
        workspaceId,
        objectiveId,
        metrics: [
          {
            capability: 'tool routing accuracy',
            currentScore: 62,
            targetScore: 86,
            strategicImpact: 88
          },
          {
            capability: 'output explainability',
            currentScore: 70,
            targetScore: 84,
            strategicImpact: 72
          }
        ],
        maxPrioritizedExperiments: 2,
        connectedAccountByToolkit
      });

    case 'goal-objective-engine': {
      const goal = goalController.createGoal({
        title: `Execution goal: ${headline}`,
        ownerEngineId: context.agentId,
        tenantId,
        workspaceId,
        agentId: context.agentId,
        comparator: 'gte',
        targetValue: 10,
        budgetCeiling: 100_000
      });
      const updated = goalController.recordGoalKpi(goal.id, 7, {
        tenantId,
        workspaceId,
        agentId: context.agentId
      });
      return {
        goal,
        updated,
        evaluation: goalController.evaluateGoal(goal.id, {
          tenantId,
          workspaceId,
          agentId: context.agentId
        })
      };
    }

    case 'budget-governor': {
      const configured = budgetController.configureBudget({
        engineId: context.agentId,
        tenantId,
        workspaceId,
        agentId: context.agentId,
        monthlyCeiling: 120_000,
        currency: 'INR'
      });
      const check = budgetController.checkBudget(context.agentId, 2_500, {
        tenantId,
        workspaceId,
        agentId: context.agentId
      });
      const committed = check.allowed
        ? budgetController.commitSpend({
            engineId: context.agentId,
            tenantId,
            workspaceId,
            agentId: context.agentId,
            amount: 2_500,
            objectiveId,
            note: 'execution-router capability check'
          })
        : undefined;

      return {
        configured,
        check,
        committed,
        forecast: budgetController.forecastMonthlyBurn(context.agentId, {
          tenantId,
          workspaceId,
          agentId: context.agentId
        })
      };
    }

    case 'human-oversight-console':
      return {
        state: oversightController.getOversightState(),
        decision: oversightController.evaluateOversight({
          engineId: context.agentId,
          objectiveId,
          action: 'execution_router_capability_check',
          estimatedCost: 1_000,
          riskLevel: 'low'
        })
      };

    default:
      throw new AgentExecutionError(`No capability router configured for agent ${context.agentId}`);
  }
}
