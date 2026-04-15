(globalThis.TURBOPACK || (globalThis.TURBOPACK = [])).push([typeof document === "object" ? document.currentScript : undefined,
"[project]/apps/frontend/lib/mockData.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "getAgent",
    ()=>getAgent,
    "getAgentsByGroup",
    ()=>getAgentsByGroup,
    "getAgentsByScope",
    ()=>getAgentsByScope,
    "getAllAgents",
    ()=>getAllAgents,
    "getAutonomyControlSummary",
    ()=>getAutonomyControlSummary,
    "getDashboardSummary",
    ()=>getDashboardSummary,
    "getIntegrationConnections",
    ()=>getIntegrationConnections,
    "getIntegrationToolkits",
    ()=>getIntegrationToolkits,
    "listTenantWorkspaces",
    ()=>listTenantWorkspaces
]);
const AGENT_CATALOG = [
    {
        id: 'executive-orchestrator',
        name: 'Executive Orchestrator',
        group: 'executive',
        engine: 'executive-layer',
        autonomyLevel: 4
    },
    {
        id: 'universal-intelligence',
        name: 'Universal Intelligence',
        group: 'executive',
        engine: 'executive-layer',
        autonomyLevel: 3
    },
    {
        id: 'lead-intelligence',
        name: 'Lead Intelligence',
        group: 'revenue',
        engine: 'revenue-sales-engine',
        autonomyLevel: 3
    },
    {
        id: 'outreach-communication',
        name: 'Outreach Communication',
        group: 'revenue',
        engine: 'revenue-sales-engine',
        autonomyLevel: 3
    },
    {
        id: 'sales-execution',
        name: 'Sales Execution',
        group: 'revenue',
        engine: 'revenue-sales-engine',
        autonomyLevel: 3
    },
    {
        id: 'content-social',
        name: 'Content and Social',
        group: 'marketing',
        engine: 'marketing-growth-engine',
        autonomyLevel: 3
    },
    {
        id: 'paid-ads',
        name: 'Paid Ads and Campaigns',
        group: 'marketing',
        engine: 'marketing-growth-engine',
        autonomyLevel: 3
    },
    {
        id: 'seo-optimization',
        name: 'SEO and Web Optimization',
        group: 'marketing',
        engine: 'marketing-growth-engine',
        autonomyLevel: 3
    },
    {
        id: 'fullstack-dev',
        name: 'Full Stack Development',
        group: 'product',
        engine: 'product-development-engine',
        autonomyLevel: 3
    },
    {
        id: 'devops-reliability',
        name: 'DevOps and Reliability',
        group: 'product',
        engine: 'product-development-engine',
        autonomyLevel: 3
    },
    {
        id: 'performance-security',
        name: 'Performance and Security',
        group: 'product',
        engine: 'product-development-engine',
        autonomyLevel: 3
    },
    {
        id: 'design-ux',
        name: 'Design and UX Studio',
        group: 'creative',
        engine: 'creative-brand-engine',
        autonomyLevel: 3
    },
    {
        id: 'multimedia-creation',
        name: 'Multimedia Creation',
        group: 'creative',
        engine: 'creative-brand-engine',
        autonomyLevel: 3
    },
    {
        id: 'brand-identity',
        name: 'Brand Identity',
        group: 'creative',
        engine: 'creative-brand-engine',
        autonomyLevel: 3
    },
    {
        id: 'ai-engineering',
        name: 'AI Engineering',
        group: 'ai-core',
        engine: 'ai-engineering-core',
        autonomyLevel: 3
    },
    {
        id: 'prompt-intelligence',
        name: 'Prompt Intelligence',
        group: 'ai-core',
        engine: 'ai-engineering-core',
        autonomyLevel: 3
    },
    {
        id: 'multi-agent-orchestrator',
        name: 'Multi-Agent Orchestrator',
        group: 'ai-core',
        engine: 'ai-engineering-core',
        autonomyLevel: 4
    },
    {
        id: 'business-operations',
        name: 'Business Operations',
        group: 'operations',
        engine: 'operations-finance-engine',
        autonomyLevel: 3
    },
    {
        id: 'finance-billing',
        name: 'Finance and Billing',
        group: 'operations',
        engine: 'operations-finance-engine',
        autonomyLevel: 2
    },
    {
        id: 'supply-chain',
        name: 'Supply Chain and Inventory',
        group: 'operations',
        engine: 'operations-finance-engine',
        autonomyLevel: 2
    },
    {
        id: 'hr-talent',
        name: 'HR and Talent',
        group: 'operations',
        engine: 'operations-finance-engine',
        autonomyLevel: 2
    },
    {
        id: 'healthcare-operations',
        name: 'Healthcare Operations',
        group: 'industry',
        engine: 'industry-adaptation-engine',
        autonomyLevel: 3
    },
    {
        id: 'insurance-intelligence',
        name: 'Insurance Intelligence',
        group: 'industry',
        engine: 'industry-adaptation-engine',
        autonomyLevel: 3
    },
    {
        id: 'trade-logistics',
        name: 'Trade and Logistics',
        group: 'industry',
        engine: 'industry-adaptation-engine',
        autonomyLevel: 3
    },
    {
        id: 'hospitality-management',
        name: 'Hospitality Management',
        group: 'industry',
        engine: 'industry-adaptation-engine',
        autonomyLevel: 3
    },
    {
        id: 'compliance-legal',
        name: 'Compliance and Legal',
        group: 'governance',
        engine: 'governance-risk-engine',
        autonomyLevel: 1
    },
    {
        id: 'security-zero-trust',
        name: 'Security and Zero-Trust',
        group: 'governance',
        engine: 'governance-risk-engine',
        autonomyLevel: 2
    },
    {
        id: 'audit-risk-intelligence',
        name: 'Audit and Risk Intelligence',
        group: 'governance',
        engine: 'governance-risk-engine',
        autonomyLevel: 2
    },
    {
        id: 'infrastructure-management',
        name: 'Infrastructure Management',
        group: 'infrastructure',
        engine: 'infrastructure-core',
        autonomyLevel: 3
    },
    {
        id: 'service-support',
        name: 'Service and Support',
        group: 'infrastructure',
        engine: 'infrastructure-core',
        autonomyLevel: 3
    },
    {
        id: 'performance-evaluation',
        name: 'Performance Evaluation',
        group: 'evolution',
        engine: 'intelligence-evolution-core',
        autonomyLevel: 3
    },
    {
        id: 'knowledge-graph',
        name: 'Knowledge Graph',
        group: 'evolution',
        engine: 'intelligence-evolution-core',
        autonomyLevel: 3
    },
    {
        id: 'reputation-monitoring',
        name: 'Reputation Monitoring',
        group: 'evolution',
        engine: 'intelligence-evolution-core',
        autonomyLevel: 3
    },
    {
        id: 'simulation-war-engine',
        name: 'Simulation War Engine',
        group: 'evolution',
        engine: 'intelligence-evolution-core',
        autonomyLevel: 3
    },
    {
        id: 'autonomous-research',
        name: 'Autonomous Research',
        group: 'evolution',
        engine: 'intelligence-evolution-core',
        autonomyLevel: 3
    },
    {
        id: 'goal-objective-engine',
        name: 'Goal and Objective',
        group: 'autonomy',
        engine: 'autonomy-control-layer',
        autonomyLevel: 3
    },
    {
        id: 'budget-governor',
        name: 'Budget Governor',
        group: 'autonomy',
        engine: 'autonomy-control-layer',
        autonomyLevel: 2
    },
    {
        id: 'human-oversight-console',
        name: 'Human Oversight Console',
        group: 'autonomy',
        engine: 'autonomy-control-layer',
        autonomyLevel: 1
    }
];
const TENANT_WORKSPACE_CATALOG = [
    {
        tenantId: 'tenant-alpha',
        workspaceId: 'workspace-growth'
    },
    {
        tenantId: 'tenant-alpha',
        workspaceId: 'workspace-ops'
    },
    {
        tenantId: 'tenant-beta',
        workspaceId: 'workspace-enterprise'
    }
];
const INTEGRATION_TOOLKITS = [
    {
        slug: 'gmail',
        name: 'Gmail',
        categories: [
            'communication'
        ],
        authSchemes: [
            'oauth2'
        ]
    },
    {
        slug: 'googleads',
        name: 'Google Ads',
        categories: [
            'ads'
        ],
        authSchemes: [
            'oauth2'
        ]
    },
    {
        slug: 'meta_ads',
        name: 'Meta Ads',
        categories: [
            'ads'
        ],
        authSchemes: [
            'oauth2'
        ]
    },
    {
        slug: 'linkedin',
        name: 'LinkedIn',
        categories: [
            'social'
        ],
        authSchemes: [
            'oauth2'
        ]
    },
    {
        slug: 'hubspot',
        name: 'HubSpot',
        categories: [
            'crm'
        ],
        authSchemes: [
            'oauth2'
        ]
    },
    {
        slug: 'salesforce',
        name: 'Salesforce',
        categories: [
            'crm'
        ],
        authSchemes: [
            'oauth2'
        ]
    },
    {
        slug: 'apollo',
        name: 'Apollo',
        categories: [
            'prospecting'
        ],
        authSchemes: [
            'api_key'
        ]
    },
    {
        slug: 'whatsapp_business',
        name: 'WhatsApp Business',
        categories: [
            'communication'
        ],
        authSchemes: [
            'oauth2'
        ]
    },
    {
        slug: 'slack',
        name: 'Slack',
        categories: [
            'communication'
        ],
        authSchemes: [
            'oauth2'
        ]
    },
    {
        slug: 'notion',
        name: 'Notion',
        categories: [
            'knowledge'
        ],
        authSchemes: [
            'oauth2'
        ]
    },
    {
        slug: 'github',
        name: 'GitHub',
        categories: [
            'engineering'
        ],
        authSchemes: [
            'oauth2'
        ]
    },
    {
        slug: 'linear',
        name: 'Linear',
        categories: [
            'engineering'
        ],
        authSchemes: [
            'oauth2'
        ]
    },
    {
        slug: 'jira',
        name: 'Jira',
        categories: [
            'engineering'
        ],
        authSchemes: [
            'oauth2'
        ]
    },
    {
        slug: 'vercel',
        name: 'Vercel',
        categories: [
            'deployment'
        ],
        authSchemes: [
            'oauth2'
        ]
    },
    {
        slug: 'netlify',
        name: 'Netlify',
        categories: [
            'deployment'
        ],
        authSchemes: [
            'oauth2'
        ]
    },
    {
        slug: 'figma',
        name: 'Figma',
        categories: [
            'design'
        ],
        authSchemes: [
            'oauth2'
        ]
    },
    {
        slug: 'asana',
        name: 'Asana',
        categories: [
            'operations'
        ],
        authSchemes: [
            'oauth2'
        ]
    },
    {
        slug: 'clickup',
        name: 'ClickUp',
        categories: [
            'operations'
        ],
        authSchemes: [
            'oauth2'
        ]
    },
    {
        slug: 'microsoft_teams',
        name: 'Microsoft Teams',
        categories: [
            'communication'
        ],
        authSchemes: [
            'oauth2'
        ]
    },
    {
        slug: 'google_drive',
        name: 'Google Drive',
        categories: [
            'workspace'
        ],
        authSchemes: [
            'oauth2'
        ]
    },
    {
        slug: 'google_sheets',
        name: 'Google Sheets',
        categories: [
            'workspace'
        ],
        authSchemes: [
            'oauth2'
        ]
    },
    {
        slug: 'google_calendar',
        name: 'Google Calendar',
        categories: [
            'scheduling'
        ],
        authSchemes: [
            'oauth2'
        ]
    },
    {
        slug: 'supabase',
        name: 'Supabase',
        categories: [
            'database'
        ],
        authSchemes: [
            'oauth2'
        ]
    },
    {
        slug: 'shopify',
        name: 'Shopify',
        categories: [
            'commerce'
        ],
        authSchemes: [
            'oauth2'
        ]
    },
    {
        slug: 'bamboohr',
        name: 'BambooHR',
        categories: [
            'hr'
        ],
        authSchemes: [
            'oauth2'
        ]
    },
    {
        slug: 'ashby',
        name: 'Ashby',
        categories: [
            'hr'
        ],
        authSchemes: [
            'oauth2'
        ]
    },
    {
        slug: 'quickbooks',
        name: 'QuickBooks',
        categories: [
            'finance'
        ],
        authSchemes: [
            'oauth2'
        ]
    },
    {
        slug: 'xero',
        name: 'Xero',
        categories: [
            'finance'
        ],
        authSchemes: [
            'oauth2'
        ]
    },
    {
        slug: 'airtable',
        name: 'Airtable',
        categories: [
            'operations'
        ],
        authSchemes: [
            'oauth2'
        ]
    },
    {
        slug: 'shippo',
        name: 'Shippo',
        categories: [
            'logistics'
        ],
        authSchemes: [
            'oauth2'
        ]
    },
    {
        slug: 'easypost',
        name: 'EasyPost',
        categories: [
            'logistics'
        ],
        authSchemes: [
            'oauth2'
        ]
    },
    {
        slug: 'cloudbeds',
        name: 'Cloudbeds',
        categories: [
            'hospitality'
        ],
        authSchemes: [
            'oauth2'
        ]
    },
    {
        slug: 'calendly',
        name: 'Calendly',
        categories: [
            'scheduling'
        ],
        authSchemes: [
            'oauth2'
        ]
    },
    {
        slug: 'stripe',
        name: 'Stripe',
        categories: [
            'payments'
        ],
        authSchemes: [
            'oauth2'
        ]
    },
    {
        slug: 'instagram',
        name: 'Instagram',
        categories: [
            'social'
        ],
        authSchemes: [
            'oauth2'
        ]
    },
    {
        slug: 'x',
        name: 'X (Twitter)',
        categories: [
            'social'
        ],
        authSchemes: [
            'oauth2'
        ]
    }
];
const INTEGRATION_CONNECTIONS = [
    {
        tenantId: 'tenant-alpha',
        workspaceId: 'workspace-growth',
        userId: 'tenant_tenant-alpha',
        toolkitSlug: 'gmail',
        connectionId: 'conn-gmail-1',
        status: 'ACTIVE',
        scopes: [],
        connectedAt: '2026-02-20T09:00:00.000Z',
        updatedAt: '2026-02-20T09:00:00.000Z'
    },
    {
        tenantId: 'tenant-alpha',
        workspaceId: 'workspace-growth',
        userId: 'tenant_tenant-alpha',
        toolkitSlug: 'googleads',
        connectionId: 'conn-googleads-1',
        status: 'ACTIVE',
        scopes: [],
        connectedAt: '2026-02-20T09:01:00.000Z',
        updatedAt: '2026-02-20T09:01:00.000Z'
    },
    {
        tenantId: 'tenant-alpha',
        workspaceId: 'workspace-growth',
        userId: 'tenant_tenant-alpha',
        toolkitSlug: 'meta_ads',
        connectionId: 'conn-meta-1',
        status: 'INITIATED',
        scopes: [],
        connectedAt: '2026-02-21T11:12:00.000Z',
        updatedAt: '2026-02-21T11:12:00.000Z'
    },
    {
        tenantId: 'tenant-beta',
        workspaceId: 'workspace-enterprise',
        userId: 'tenant_tenant-beta',
        toolkitSlug: 'stripe',
        connectionId: 'conn-stripe-1',
        status: 'ACTIVE',
        scopes: [],
        connectedAt: '2026-02-21T13:30:00.000Z',
        updatedAt: '2026-02-21T13:30:00.000Z'
    }
];
function deterministic(seed, min, max) {
    let value = 0;
    for(let index = 0; index < seed.length; index += 1){
        value += seed.charCodeAt(index) * (index + 1);
    }
    return min + value % (max - min + 1);
}
function inferState(seed) {
    const score = deterministic(seed, 0, 100);
    if (score >= 92) {
        return 'blocked';
    }
    if (score >= 76) {
        return 'degraded';
    }
    if (score >= 38) {
        return 'running';
    }
    return 'idle';
}
function statusCounts(agents) {
    const counts = {
        idle: 0,
        running: 0,
        degraded: 0,
        blocked: 0
    };
    for (const agent of agents){
        counts[agent.state] += 1;
    }
    return counts;
}
function workflowForAgent(agentId) {
    const base = deterministic(`${agentId}:wf`, 0, 100);
    if (base >= 88) {
        return [
            {
                name: 'Pre-flight validation',
                owner: agentId,
                status: 'done'
            },
            {
                name: 'Execution cycle',
                owner: agentId,
                status: 'blocked'
            },
            {
                name: 'Post-run reporting',
                owner: agentId,
                status: 'todo'
            }
        ];
    }
    if (base >= 60) {
        return [
            {
                name: 'Pre-flight validation',
                owner: agentId,
                status: 'done'
            },
            {
                name: 'Execution cycle',
                owner: agentId,
                status: 'running'
            },
            {
                name: 'Post-run reporting',
                owner: agentId,
                status: 'todo'
            }
        ];
    }
    return [
        {
            name: 'Pre-flight validation',
            owner: agentId,
            status: 'done'
        },
        {
            name: 'Execution cycle',
            owner: agentId,
            status: 'done'
        },
        {
            name: 'Post-run reporting',
            owner: agentId,
            status: 'done'
        }
    ];
}
function scopeForIndex(index) {
    const slot = TENANT_WORKSPACE_CATALOG[index % TENANT_WORKSPACE_CATALOG.length];
    return {
        tenantId: slot.tenantId,
        workspaceId: slot.workspaceId
    };
}
function buildAgent(entry, index) {
    const scope = scopeForIndex(index);
    const kpiValue = deterministic(`${entry.id}:kpi`, 58, 97);
    const kpiTarget = 90 + deterministic(`${entry.id}:target`, 0, 8);
    const budgetCeiling = deterministic(`${entry.id}:budgetCeiling`, 60_000, 280_000);
    const spendPct = deterministic(`${entry.id}:spendPct`, 32, 96) / 100;
    const spent = Math.round(budgetCeiling * spendPct);
    const trendSeed = deterministic(`${entry.id}:trend`, 0, 2);
    const trend = trendSeed === 0 ? 'down' : trendSeed === 1 ? 'flat' : 'up';
    return {
        id: entry.id,
        name: entry.name,
        tenantId: scope.tenantId,
        workspaceId: scope.workspaceId,
        group: entry.group,
        engine: entry.engine,
        autonomyLevel: entry.autonomyLevel,
        state: inferState(entry.id),
        kpi: {
            label: 'Execution Quality',
            value: kpiValue,
            target: kpiTarget,
            unit: '%',
            trend
        },
        budget: {
            ceiling: budgetCeiling,
            spent,
            currency: 'INR'
        },
        workflows: workflowForAgent(entry.id),
        lastUpdated: '2026-02-23T09:30:00.000Z'
    };
}
const AGENTS = AGENT_CATALOG.map(_c = (entry, index)=>buildAgent(entry, index));
_c1 = AGENTS;
function groupScores(agents) {
    const groups = Array.from(new Set(agents.map((agent)=>agent.group)));
    const output = {};
    for (const group of groups){
        const subset = agents.filter((agent)=>agent.group === group);
        const score = subset.length === 0 ? 0 : Math.round(subset.reduce((sum, agent)=>sum + agent.kpi.value / agent.kpi.target * 100, 0) / subset.length);
        output[group] = score;
    }
    return output;
}
function getAllAgents() {
    return AGENTS.map((agent)=>({
            ...agent,
            budget: {
                ...agent.budget
            },
            kpi: {
                ...agent.kpi
            },
            workflows: agent.workflows.map((workflow)=>({
                    ...workflow
                }))
        }));
}
function getAgentsByGroup(group) {
    return getAllAgents().filter((agent)=>agent.group === group);
}
function getAgentsByScope(scope) {
    return getAllAgents().filter((agent)=>{
        if (agent.tenantId !== scope.tenantId) {
            return false;
        }
        if (scope.workspaceId && agent.workspaceId !== scope.workspaceId) {
            return false;
        }
        return true;
    });
}
function listTenantWorkspaces() {
    const seen = new Set();
    const output = [];
    for (const agent of AGENTS){
        const key = `${agent.tenantId}:${agent.workspaceId}`;
        if (seen.has(key)) {
            continue;
        }
        seen.add(key);
        output.push({
            tenantId: agent.tenantId,
            workspaceId: agent.workspaceId
        });
    }
    return output;
}
function getDashboardSummary() {
    const agents = getAllAgents();
    const blockedAgents = agents.filter((agent)=>agent.state === 'blocked');
    const degradedAgents = agents.filter((agent)=>agent.state === 'degraded');
    const highSpendAgents = agents.filter((agent)=>agent.budget.spent / agent.budget.ceiling > 0.85);
    const alerts = [
        ...blockedAgents.map((agent)=>({
                severity: 'critical',
                message: `${agent.name} is blocked and requires manual intervention.`,
                agentId: agent.id
            })),
        ...degradedAgents.slice(0, 4).map((agent)=>({
                severity: 'warning',
                message: `${agent.name} is in degraded mode with active execution.`,
                agentId: agent.id
            })),
        ...highSpendAgents.slice(0, 4).map((agent)=>({
                severity: 'info',
                message: `${agent.name} has consumed over 85% of monthly budget.`,
                agentId: agent.id
            }))
    ];
    const portfolioScore = agents.length === 0 ? 0 : Number((agents.reduce((sum, agent)=>sum + agent.kpi.value / agent.kpi.target * 100, 0) / agents.length).toFixed(2));
    return {
        generatedAt: '2026-02-23T10:00:00.000Z',
        portfolioScore,
        agents,
        alerts,
        statusCounts: statusCounts(agents),
        groupScores: groupScores(agents)
    };
}
function getAutonomyControlSummary() {
    const agents = getAllAgents();
    const blockedAgents = agents.filter((agent)=>agent.state === 'blocked').map((agent)=>agent.id);
    const totalCeiling = agents.reduce((sum, agent)=>sum + agent.budget.ceiling, 0);
    const totalSpent = agents.reduce((sum, agent)=>sum + agent.budget.spent, 0);
    const monthlyBurnPct = totalCeiling === 0 ? 0 : Number((totalSpent / totalCeiling * 100).toFixed(2));
    const completedGoals = agents.filter((agent)=>agent.kpi.value >= agent.kpi.target).length;
    const goalCompletionPct = Number((completedGoals / agents.length * 100).toFixed(2));
    const budgetAlerts = agents.filter((agent)=>agent.budget.spent / agent.budget.ceiling > 0.9).map((agent)=>`${agent.name} budget threshold exceeded 90%`);
    return {
        goalCompletionPct,
        monthlyBurnPct,
        oversightState: blockedAgents.length > 4 ? 'emergency' : blockedAgents.length > 0 ? 'watch' : 'normal',
        blockedAgents,
        budgetAlerts
    };
}
function getAgent(agentId) {
    return getAllAgents().find((agent)=>agent.id === agentId);
}
function getIntegrationToolkits() {
    return INTEGRATION_TOOLKITS.map((toolkit)=>({
            ...toolkit
        }));
}
function getIntegrationConnections(scope) {
    return INTEGRATION_CONNECTIONS.filter((connection)=>{
        if (scope?.tenantId && connection.tenantId !== scope.tenantId) {
            return false;
        }
        if (scope?.workspaceId && connection.workspaceId !== scope.workspaceId) {
            return false;
        }
        return true;
    }).map((connection)=>({
            ...connection,
            scopes: [
                ...connection.scopes
            ]
        }));
}
var _c, _c1;
__turbopack_context__.k.register(_c, "AGENTS$AGENT_CATALOG.map");
__turbopack_context__.k.register(_c1, "AGENTS");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/apps/frontend/lib/settings.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "loadFrontendSettings",
    ()=>loadFrontendSettings
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$build$2f$polyfills$2f$process$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = /*#__PURE__*/ __turbopack_context__.i("[project]/node_modules/.pnpm/next@16.1.6_@babel+core@7.29.0_@opentelemetry+api@1.9.0_react-dom@19.2.4_react@19.2.4__react@19.2.4/node_modules/next/dist/build/polyfills/process.js [app-client] (ecmascript)");
function parsePositiveNumber(value, fallback) {
    const parsed = Number(value);
    if (!Number.isFinite(parsed) || parsed <= 0) {
        return fallback;
    }
    return parsed;
}
function loadFrontendSettings() {
    const isProd = ("TURBOPACK compile-time value", "development") === 'production';
    const configuredMode = ("TURBOPACK compile-time truthy", 1) ? 'mock' : "TURBOPACK unreachable";
    return {
        apiMode: ("TURBOPACK compile-time falsy", 0) ? "TURBOPACK unreachable" : configuredMode,
        apiBaseUrl: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$build$2f$polyfills$2f$process$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].env.NEXT_PUBLIC_API_BASE_URL ?? '',
        refreshIntervalMs: parsePositiveNumber(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$build$2f$polyfills$2f$process$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].env.NEXT_PUBLIC_REFRESH_INTERVAL_MS, 30_000),
        realtimeEnabled: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$build$2f$polyfills$2f$process$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].env.NEXT_PUBLIC_REALTIME !== 'false',
        websocketUrl: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$build$2f$polyfills$2f$process$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].env.NEXT_PUBLIC_WS_URL ?? 'ws://localhost:3030/frontend-events',
        sseUrl: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$build$2f$polyfills$2f$process$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].env.NEXT_PUBLIC_SSE_URL,
        preferredCurrency: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$build$2f$polyfills$2f$process$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].env.NEXT_PUBLIC_CURRENCY === 'USD' ? 'USD' : 'INR'
    };
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/apps/frontend/lib/realtime.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "RealtimeClient",
    ()=>RealtimeClient,
    "clearWebsocketState",
    ()=>clearWebsocketState,
    "connectWebsocket",
    ()=>connectWebsocket,
    "publishSocketEvent",
    ()=>publishSocketEvent
]);
const inMemoryChannels = new Map();
function memoryTopic(url, topic) {
    const byTopic = inMemoryChannels.get(url) ?? new Map();
    inMemoryChannels.set(url, byTopic);
    const handlers = byTopic.get(topic) ?? new Set();
    byTopic.set(topic, handlers);
    return handlers;
}
function removeMemoryTopic(url, topic, handler) {
    const byTopic = inMemoryChannels.get(url);
    if (!byTopic) {
        return;
    }
    const handlers = byTopic.get(topic);
    if (!handlers) {
        return;
    }
    handlers.delete(handler);
    if (handlers.size === 0) {
        byTopic.delete(topic);
    }
    if (byTopic.size === 0) {
        inMemoryChannels.delete(url);
    }
}
function publishSocketEvent(url, topic, payload) {
    const handlers = memoryTopic(url, topic);
    if (handlers.size === 0) {
        return;
    }
    const event = {
        topic,
        payload,
        timestamp: new Date().toISOString()
    };
    for (const handler of handlers){
        handler(event);
    }
}
class RealtimeClient {
    socketUrl;
    sseUrl;
    authToken;
    maxReconnectAttempts;
    runtime;
    socket;
    sse;
    reconnectAttempt = 0;
    reconnectTimer;
    closed = false;
    subscriptions = new Map();
    constructor(options, runtime = globalThis){
        this.socketUrl = options.websocketUrl;
        this.sseUrl = options.sseUrl;
        this.authToken = options.authToken;
        this.maxReconnectAttempts = options.maxReconnectAttempts ?? 8;
        this.runtime = runtime;
        this.connect();
    }
    subscribe(topic, handler) {
        const handlers = this.subscriptions.get(topic) ?? new Set();
        handlers.add(handler);
        this.subscriptions.set(topic, handlers);
        memoryTopic(this.socketUrl, topic).add(handler);
        return {
            unsubscribe: ()=>{
                const existing = this.subscriptions.get(topic);
                if (!existing) {
                    return;
                }
                existing.delete(handler);
                removeMemoryTopic(this.socketUrl, topic, handler);
                if (existing.size === 0) {
                    this.subscriptions.delete(topic);
                }
            }
        };
    }
    emit(topic, payload) {
        const event = {
            topic,
            payload,
            timestamp: new Date().toISOString()
        };
        if (this.socket && this.socket.readyState === this.runtime.WebSocket?.OPEN) {
            this.socket.send(JSON.stringify(event));
            return;
        }
        publishSocketEvent(this.socketUrl, topic, payload);
    }
    disconnect() {
        this.closed = true;
        if (this.reconnectTimer) {
            clearTimeout(this.reconnectTimer);
            this.reconnectTimer = undefined;
        }
        this.socket?.close();
        this.sse?.close();
        this.socket = undefined;
        this.sse = undefined;
        for (const [topic, handlers] of this.subscriptions){
            for (const handler of handlers){
                removeMemoryTopic(this.socketUrl, topic, handler);
            }
        }
    }
    connect() {
        if (this.closed) {
            return;
        }
        const WebSocketImpl = this.runtime.WebSocket;
        if (!WebSocketImpl) {
            this.bindSseOrMemory();
            return;
        }
        const wsUrl = new URL(this.socketUrl, ("TURBOPACK compile-time falsy", 0) ? "TURBOPACK unreachable" : window.location.origin);
        if (this.authToken) {
            wsUrl.searchParams.set('token', this.authToken);
        }
        this.socket = new WebSocketImpl(wsUrl.toString());
        this.socket.onopen = ()=>{
            this.reconnectAttempt = 0;
            this.bindTopicSubscriptions();
        };
        this.socket.onmessage = (message)=>{
            const parsed = this.parsePayload(message.data);
            if (!parsed) {
                return;
            }
            this.dispatch(parsed.topic, parsed.payload, parsed.timestamp);
        };
        this.socket.onerror = ()=>{
            this.bindSseOrMemory();
        };
        this.socket.onclose = ()=>{
            this.scheduleReconnect();
        };
    }
    bindSseOrMemory() {
        const EventSourceImpl = this.runtime.EventSource;
        if (!EventSourceImpl || !this.sseUrl) {
            this.bindTopicSubscriptions();
            return;
        }
        const url = new URL(this.sseUrl, ("TURBOPACK compile-time falsy", 0) ? "TURBOPACK unreachable" : window.location.origin);
        if (this.authToken) {
            url.searchParams.set('token', this.authToken);
        }
        this.sse = new EventSourceImpl(url.toString(), {
            withCredentials: true
        });
        this.sse.onmessage = (event)=>{
            const parsed = this.parsePayload(event.data);
            if (!parsed) {
                return;
            }
            this.dispatch(parsed.topic, parsed.payload, parsed.timestamp);
        };
        this.sse.onerror = ()=>{
            this.scheduleReconnect();
        };
        this.bindTopicSubscriptions();
    }
    parsePayload(raw) {
        if (typeof raw !== 'string') {
            return undefined;
        }
        try {
            const parsed = JSON.parse(raw);
            if (typeof parsed.topic !== 'string') {
                return undefined;
            }
            return {
                topic: parsed.topic,
                payload: parsed.payload,
                timestamp: typeof parsed.timestamp === 'string' ? parsed.timestamp : new Date().toISOString()
            };
        } catch  {
            return undefined;
        }
    }
    bindTopicSubscriptions() {
        for (const [topic, handlers] of this.subscriptions){
            const memoryHandlers = memoryTopic(this.socketUrl, topic);
            for (const handler of handlers){
                memoryHandlers.add(handler);
            }
        }
    }
    dispatch(topic, payload, timestamp) {
        const handlers = this.subscriptions.get(topic);
        if (!handlers || handlers.size === 0) {
            return;
        }
        for (const handler of handlers){
            handler({
                topic,
                payload,
                timestamp
            });
        }
    }
    scheduleReconnect() {
        if (this.closed) {
            return;
        }
        if (this.reconnectAttempt >= this.maxReconnectAttempts) {
            return;
        }
        this.reconnectAttempt += 1;
        const backoffMs = Math.min(20_000, 500 * 2 ** this.reconnectAttempt);
        this.reconnectTimer = setTimeout(()=>{
            this.connect();
        }, backoffMs);
    }
}
function connectWebsocket(url, options) {
    return new RealtimeClient({
        websocketUrl: url,
        sseUrl: options?.sseUrl,
        authToken: options?.authToken
    });
}
function clearWebsocketState() {
    inMemoryChannels.clear();
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/apps/frontend/lib/websocket.ts [app-client] (ecmascript) <locals>", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([]);
var __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$realtime$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/apps/frontend/lib/realtime.ts [app-client] (ecmascript)");
;
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/apps/frontend/lib/api.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "ApiClient",
    ()=>ApiClient,
    "apiDelete",
    ()=>apiDelete,
    "apiGet",
    ()=>apiGet,
    "apiPost",
    ()=>apiPost,
    "buildIntegrationCards",
    ()=>buildIntegrationCards,
    "buildIntegrationOverview",
    ()=>buildIntegrationOverview,
    "createApiClient",
    ()=>createApiClient,
    "createBillingPortalSession",
    ()=>createBillingPortalSession,
    "fetchAgents",
    ()=>fetchAgents,
    "fetchAutonomy",
    ()=>fetchAutonomy,
    "fetchDashboard",
    ()=>fetchDashboard,
    "fetchFallbackSlo",
    ()=>fetchFallbackSlo,
    "fetchIntegrationOverview",
    ()=>fetchIntegrationOverview,
    "fetchWorkspaceUsage",
    ()=>fetchWorkspaceUsage
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$build$2f$polyfills$2f$process$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = /*#__PURE__*/ __turbopack_context__.i("[project]/node_modules/.pnpm/next@16.1.6_@babel+core@7.29.0_@opentelemetry+api@1.9.0_react-dom@19.2.4_react@19.2.4__react@19.2.4/node_modules/next/dist/build/polyfills/process.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$mockData$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/apps/frontend/lib/mockData.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$settings$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/apps/frontend/lib/settings.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$websocket$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/apps/frontend/lib/websocket.ts [app-client] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$realtime$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/apps/frontend/lib/realtime.ts [app-client] (ecmascript)");
;
;
;
const runtimeSettings = (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$settings$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["loadFrontendSettings"])();
const DEFAULT_OPTIONS = {
    baseUrl: runtimeSettings.apiBaseUrl,
    timeoutMs: 8_000,
    retries: 2,
    mode: runtimeSettings.apiMode,
    headers: {}
};
const MOCK_TOOLKITS = (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$mockData$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["getIntegrationToolkits"])();
const MOCK_CONNECTIONS = [
    ...(0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$mockData$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["getIntegrationConnections"])()
];
const MOCK_CUSTOM_KEYS = [];
const MOCK_OVERRIDES = new Map();
const MOCK_ONBOARDING = new Map();
const MOCK_EVENTS = new Map();
const MOCK_WS_URL = 'ws://localhost:3030/frontend-events';
function now() {
    return new Date().toISOString();
}
function uid(prefix) {
    return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
}
function parsePath(path) {
    const url = new URL(path, 'http://localhost');
    return {
        pathname: url.pathname,
        params: url.searchParams
    };
}
function asObject(body) {
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return undefined;
    }
    return body;
}
function toScope(body, params) {
    const object = asObject(body);
    return {
        tenantId: (typeof object?.tenantId === 'string' ? object.tenantId : undefined) ?? params.get('tenantId') ?? 'tenant-alpha',
        workspaceId: (typeof object?.workspaceId === 'string' ? object.workspaceId : undefined) ?? params.get('workspaceId') ?? 'workspace-growth'
    };
}
function healthForConnection(connection) {
    if (!connection || connection.status === 'DISCONNECTED') {
        return 'disconnected';
    }
    if (connection.status === 'FAILED' || connection.status === 'EXPIRED') {
        return 'critical';
    }
    if (connection.status === 'INITIATED' || connection.status === 'INACTIVE') {
        return 'degraded';
    }
    const updatedMs = Date.parse(connection.updatedAt);
    if (Number.isNaN(updatedMs)) {
        return 'healthy';
    }
    return Date.now() - updatedMs > 1000 * 60 * 60 * 48 ? 'degraded' : 'healthy';
}
function summaryForConnection(connection) {
    if (!connection) {
        return 'No connection established yet';
    }
    if (connection.status === 'ACTIVE') {
        return 'Last action synced successfully';
    }
    if (connection.status === 'INITIATED') {
        return 'OAuth handshake in progress';
    }
    if (connection.status === 'FAILED') {
        return 'Connection failed, reconnect required';
    }
    return `Connection status: ${connection.status}`;
}
function latestConnection(connections, toolkitSlug) {
    return connections.filter((connection)=>connection.toolkitSlug === toolkitSlug).sort((left, right)=>Date.parse(right.updatedAt) - Date.parse(left.updatedAt))[0];
}
function buildIntegrationOverview(toolkits, connections, scope) {
    return toolkits.map((toolkit)=>{
        const connection = latestConnection(connections, toolkit.slug);
        const health = healthForConnection(connection);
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
            lastActionSummary: summaryForConnection(connection)
        };
    });
}
function mockCycleEvents(input) {
    const fallbackToolkit = input.connectedToolkits.includes('slack') ? 'slack' : input.connectedToolkits[0] ?? 'notion';
    return [
        {
            id: uid('event'),
            cycleSessionId: input.cycleSessionId,
            tenantId: input.tenantId,
            workspaceId: input.workspaceId,
            type: 'progress',
            severity: 'info',
            message: 'Demo cycle preflight completed.',
            progressPct: 15,
            createdAt: now()
        },
        {
            id: uid('event'),
            cycleSessionId: input.cycleSessionId,
            tenantId: input.tenantId,
            workspaceId: input.workspaceId,
            type: 'agent_log',
            severity: 'info',
            message: 'executive-orchestrator assigned first objective bundle.',
            progressPct: 35,
            agentId: 'executive-orchestrator',
            createdAt: now()
        },
        {
            id: uid('event'),
            cycleSessionId: input.cycleSessionId,
            tenantId: input.tenantId,
            workspaceId: input.workspaceId,
            type: 'fallback_alert',
            severity: 'warning',
            message: `fallback executed for ${fallbackToolkit}; persistent write completed.`,
            progressPct: 74,
            agentId: 'reputation-monitoring',
            createdAt: now()
        },
        {
            id: uid('event'),
            cycleSessionId: input.cycleSessionId,
            tenantId: input.tenantId,
            workspaceId: input.workspaceId,
            type: 'completed',
            severity: 'info',
            message: 'Demo cycle completed successfully.',
            progressPct: 100,
            createdAt: now()
        }
    ];
}
function resolveOnboarding(body, params) {
    const object = asObject(body);
    const onboardingSessionId = (typeof object?.onboardingSessionId === 'string' ? object.onboardingSessionId : undefined) ?? params.get('onboardingSessionId');
    if (!onboardingSessionId) {
        throw new Error('onboardingSessionId is required');
    }
    const session = MOCK_ONBOARDING.get(onboardingSessionId);
    if (!session) {
        throw new Error(`onboarding session not found: ${onboardingSessionId}`);
    }
    return session;
}
function overrideMapKey(input) {
    return `${input.tenantId}:${input.workspaceId}:${input.agentId}:${input.toolkitSlug}`;
}
function withTimeout(promise, timeoutMs) {
    return new Promise((resolve, reject)=>{
        const timer = setTimeout(()=>{
            reject(new Error(`API request timed out after ${timeoutMs}ms`));
        }, timeoutMs);
        promise.then((value)=>{
            clearTimeout(timer);
            resolve(value);
        }).catch((error)=>{
            clearTimeout(timer);
            reject(error);
        });
    });
}
function mockRequest(method, path, body) {
    const { pathname, params } = parsePath(path);
    const scope = toScope(body, params);
    const object = asObject(body);
    if (method === 'GET' && pathname === '/v1/dashboard') {
        return (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$mockData$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["getDashboardSummary"])();
    }
    if (method === 'GET' && pathname === '/v1/agents') {
        return {
            items: (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$mockData$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["getAllAgents"])()
        };
    }
    if (method === 'GET' && pathname === '/v1/autonomy') {
        return (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$mockData$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["getAutonomyControlSummary"])();
    }
    if (method === 'GET' && pathname === '/v1/integrations/available-toolkits') {
        return {
            items: MOCK_TOOLKITS
        };
    }
    if (method === 'GET' && pathname === '/v1/integrations/my-connections') {
        return {
            items: MOCK_CONNECTIONS.filter((connection)=>connection.tenantId === scope.tenantId && connection.workspaceId === scope.workspaceId && connection.status !== 'DISCONNECTED')
        };
    }
    if (method === 'GET' && pathname === '/v1/integrations/overview') {
        const scopedConnections = MOCK_CONNECTIONS.filter((connection)=>connection.tenantId === scope.tenantId && connection.workspaceId === scope.workspaceId);
        return {
            items: buildIntegrationOverview(MOCK_TOOLKITS, scopedConnections, scope),
            generatedAt: now()
        };
    }
    if (method === 'GET' && pathname === '/v1/integrations/fallback-slo') {
        return {
            tenantId: scope.tenantId,
            workspaceId: scope.workspaceId,
            observedAt: now(),
            fallbackRate: 0.06,
            errorRate: 0.03,
            actionSuccessRate: 0.96,
            recoveryTimeMinutes: 9.5,
            criticalConnectionUptimePct: 99.2,
            targets: {
                fallbackRateMax: 0.1,
                recoveryTimeMaxMinutes: 30,
                criticalConnectionUptimeMinPct: 99
            },
            status: {
                fallbackRate: 'pass',
                recoveryTime: 'pass',
                criticalConnectionUptime: 'pass'
            }
        };
    }
    if (method === 'POST' && pathname === '/v1/integrations/initiate-connect') {
        if (!object || typeof object.toolkitSlug !== 'string') {
            throw new Error('toolkitSlug is required');
        }
        const connection = {
            tenantId: scope.tenantId,
            workspaceId: scope.workspaceId,
            userId: `tenant_${scope.tenantId}`,
            toolkitSlug: object.toolkitSlug,
            connectionId: uid(`conn-${object.toolkitSlug}`),
            status: 'INITIATED',
            scopes: [],
            redirectUrl: `https://oauth.composio.dev/mock?toolkit=${object.toolkitSlug}`,
            connectedAt: now(),
            updatedAt: now()
        };
        MOCK_CONNECTIONS.push(connection);
        return connection;
    }
    if (method === 'POST' && pathname === '/v1/integrations/reconnect') {
        const toolkitSlug = (typeof object?.toolkitSlug === 'string' ? object.toolkitSlug : undefined) ?? (()=>{
            const connectionId = typeof object?.connectionId === 'string' ? object.connectionId : undefined;
            if (!connectionId) {
                return undefined;
            }
            return MOCK_CONNECTIONS.find((item)=>item.connectionId === connectionId)?.toolkitSlug;
        })();
        if (!toolkitSlug) {
            throw new Error('toolkitSlug or connectionId is required');
        }
        for (const connection of MOCK_CONNECTIONS){
            if (connection.tenantId === scope.tenantId && connection.workspaceId === scope.workspaceId && connection.toolkitSlug === toolkitSlug && connection.status !== 'DISCONNECTED') {
                connection.status = 'DISCONNECTED';
                connection.updatedAt = now();
            }
        }
        const connection = {
            tenantId: scope.tenantId,
            workspaceId: scope.workspaceId,
            userId: `tenant_${scope.tenantId}`,
            toolkitSlug,
            connectionId: uid(`conn-${toolkitSlug}`),
            status: 'INITIATED',
            scopes: [],
            redirectUrl: `https://oauth.composio.dev/mock?toolkit=${toolkitSlug}&reconnect=true`,
            connectedAt: now(),
            updatedAt: now()
        };
        MOCK_CONNECTIONS.push(connection);
        return connection;
    }
    if (method === 'GET' && pathname === '/v1/integrations/callback') {
        const connectionId = params.get('connectionId');
        if (!connectionId) {
            throw new Error('connectionId is required');
        }
        const connection = MOCK_CONNECTIONS.find((item)=>item.connectionId === connectionId);
        if (!connection) {
            throw new Error('connection not found');
        }
        connection.status = params.get('status') === 'failed' ? 'FAILED' : 'ACTIVE';
        connection.updatedAt = now();
        return connection;
    }
    if (method === 'DELETE' && pathname === '/v1/integrations/disconnect') {
        const connectionId = typeof object?.connectionId === 'string' ? object.connectionId : undefined;
        if (!connectionId) {
            throw new Error('connectionId is required');
        }
        const connection = MOCK_CONNECTIONS.find((item)=>item.connectionId === connectionId);
        if (!connection) {
            return {
                ok: false
            };
        }
        connection.status = 'DISCONNECTED';
        connection.updatedAt = now();
        return {
            ok: true
        };
    }
    if (method === 'GET' && pathname === '/v1/integrations/custom-api-keys') {
        return {
            items: MOCK_CUSTOM_KEYS.filter((item)=>item.tenantId === scope.tenantId && item.workspaceId === scope.workspaceId && item.status === 'active')
        };
    }
    if (method === 'POST' && pathname === '/v1/integrations/custom-api-keys') {
        if (!object || typeof object.integrationSlug !== 'string' || typeof object.label !== 'string' || typeof object.apiKey !== 'string') {
            throw new Error('integrationSlug, label, and apiKey are required');
        }
        const existing = MOCK_CUSTOM_KEYS.find((item)=>item.tenantId === scope.tenantId && item.workspaceId === scope.workspaceId && item.integrationSlug === object.integrationSlug);
        const masked = object.apiKey.length <= 8 ? '********' : `${object.apiKey.slice(0, 4)}****${object.apiKey.slice(-4)}`;
        const record = {
            tenantId: scope.tenantId,
            workspaceId: scope.workspaceId,
            integrationSlug: object.integrationSlug,
            label: object.label,
            maskedKey: masked,
            keyRef: `vault://tenant/${scope.tenantId}/workspace/${scope.workspaceId}/${object.integrationSlug}`,
            status: 'active',
            createdAt: existing?.createdAt ?? now(),
            updatedAt: now()
        };
        if (existing) {
            const index = MOCK_CUSTOM_KEYS.indexOf(existing);
            MOCK_CUSTOM_KEYS[index] = record;
        } else {
            MOCK_CUSTOM_KEYS.push(record);
        }
        return record;
    }
    if (method === 'DELETE' && pathname === '/v1/integrations/custom-api-keys') {
        const slug = typeof object?.integrationSlug === 'string' ? object.integrationSlug : undefined;
        if (!slug) {
            throw new Error('integrationSlug is required');
        }
        const existing = MOCK_CUSTOM_KEYS.find((item)=>item.tenantId === scope.tenantId && item.workspaceId === scope.workspaceId && item.integrationSlug === slug);
        if (existing) {
            existing.status = 'revoked';
            existing.updatedAt = now();
        }
        return {
            ok: true
        };
    }
    if (method === 'POST' && pathname === '/v1/integrations/mcp-export') {
        return {
            tenantId: scope.tenantId,
            workspaceId: scope.workspaceId,
            url: 'https://mcp.composio.dev/session/mock-session',
            sessionId: 'mock-session',
            headers: {
                authorization: 'Bearer mcp-token'
            },
            toolkits: Array.isArray(object?.toolkits) ? object.toolkits : []
        };
    }
    if (method === 'GET' && pathname === '/v1/settings/toolkit-criticality') {
        const agentId = params.get('agentId') ?? undefined;
        const items = Array.from(MOCK_OVERRIDES.values()).filter((record)=>{
            if (record.tenantId !== scope.tenantId || record.workspaceId !== scope.workspaceId) {
                return false;
            }
            if (agentId && record.agentId !== agentId) {
                return false;
            }
            return true;
        });
        return {
            items
        };
    }
    if (method === 'POST' && pathname === '/v1/settings/toolkit-criticality/upsert') {
        if (!object || typeof object.agentId !== 'string' || typeof object.toolkitSlug !== 'string' || typeof object.level !== 'string') {
            throw new Error('agentId, toolkitSlug, and level are required');
        }
        const level = object.level === 'critical' || object.level === 'high' || object.level === 'medium' || object.level === 'low' ? object.level : 'medium';
        const record = {
            tenantId: scope.tenantId,
            workspaceId: scope.workspaceId,
            agentId: object.agentId,
            toolkitSlug: object.toolkitSlug,
            level,
            updatedAt: now(),
            updatedBy: typeof object.updatedBy === 'string' ? object.updatedBy : 'workspace_admin'
        };
        MOCK_OVERRIDES.set(overrideMapKey({
            tenantId: record.tenantId,
            workspaceId: record.workspaceId,
            agentId: record.agentId,
            toolkitSlug: record.toolkitSlug
        }), record);
        return record;
    }
    if (method === 'DELETE' && pathname === '/v1/settings/toolkit-criticality') {
        if (!object || typeof object.agentId !== 'string' || typeof object.toolkitSlug !== 'string') {
            throw new Error('agentId and toolkitSlug are required');
        }
        const existed = MOCK_OVERRIDES.delete(overrideMapKey({
            tenantId: scope.tenantId,
            workspaceId: scope.workspaceId,
            agentId: object.agentId,
            toolkitSlug: object.toolkitSlug
        }));
        return {
            ok: existed
        };
    }
    if (method === 'POST' && pathname === '/v1/onboarding/signup') {
        if (!object || typeof object.email !== 'string') {
            throw new Error('email is required');
        }
        const onboardingSessionId = uid('onboarding');
        const session = {
            onboardingSessionId,
            userId: uid('user'),
            email: object.email,
            tenantId: typeof object.tenantId === 'string' ? object.tenantId : `tenant-${object.email.split('@')[0] ?? 'workspace'}`,
            workspaceId: typeof object.workspaceId === 'string' ? object.workspaceId : `workspace-${Math.random().toString(16).slice(2, 7)}`,
            workspaceName: typeof object.workspaceName === 'string' ? object.workspaceName : 'Default Workspace',
            connectedToolkits: [],
            status: 'account_created',
            createdAt: now(),
            updatedAt: now()
        };
        MOCK_ONBOARDING.set(onboardingSessionId, session);
        return session;
    }
    if (method === 'POST' && pathname === '/v1/onboarding/workspace') {
        const session = resolveOnboarding(body, params);
        if (!object || typeof object.workspaceName !== 'string') {
            throw new Error('workspaceName is required');
        }
        const updated = {
            ...session,
            workspaceName: object.workspaceName,
            workspaceId: typeof object.workspaceId === 'string' ? object.workspaceId : `workspace-${object.workspaceName.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase()}`,
            tenantId: typeof object.tenantId === 'string' ? object.tenantId : session.tenantId,
            status: 'workspace_configured',
            updatedAt: now()
        };
        MOCK_ONBOARDING.set(session.onboardingSessionId, updated);
        return updated;
    }
    if (method === 'POST' && pathname === '/v1/onboarding/connect-tools') {
        const session = resolveOnboarding(body, params);
        const toolkits = Array.isArray(object?.toolkits) ? object.toolkits.filter((item)=>typeof item === 'string') : [];
        if (toolkits.length === 0) {
            throw new Error('toolkits must include at least one toolkit slug');
        }
        const created = [];
        for (const toolkitSlug of toolkits){
            const connection = {
                tenantId: session.tenantId,
                workspaceId: session.workspaceId,
                userId: `tenant_${session.tenantId}`,
                toolkitSlug,
                connectionId: uid(`conn-${toolkitSlug}`),
                status: 'ACTIVE',
                scopes: [],
                connectedAt: now(),
                updatedAt: now()
            };
            MOCK_CONNECTIONS.push(connection);
            created.push(connection);
        }
        const updated = {
            ...session,
            connectedToolkits: Array.from(new Set([
                ...session.connectedToolkits,
                ...toolkits
            ])),
            status: 'tools_connected',
            updatedAt: now()
        };
        MOCK_ONBOARDING.set(session.onboardingSessionId, updated);
        return {
            onboardingSession: updated,
            connections: created
        };
    }
    if (method === 'POST' && pathname === '/v1/onboarding/first-goal') {
        const session = resolveOnboarding(body, params);
        if (!object || typeof object.goalTitle !== 'string') {
            throw new Error('goalTitle is required');
        }
        const updated = {
            ...session,
            goalTitle: object.goalTitle,
            budgetCeiling: typeof object.budgetCeiling === 'number' ? object.budgetCeiling : 5000,
            status: 'goal_configured',
            updatedAt: now()
        };
        MOCK_ONBOARDING.set(session.onboardingSessionId, updated);
        return {
            onboardingSession: updated,
            goalId: uid('goal'),
            goalTitle: updated.goalTitle,
            budgetCeiling: updated.budgetCeiling
        };
    }
    if (method === 'POST' && pathname === '/v1/onboarding/demo-cycle') {
        const session = resolveOnboarding(body, params);
        const cycleSessionId = uid('cycle');
        const events = mockCycleEvents({
            cycleSessionId,
            tenantId: session.tenantId,
            workspaceId: session.workspaceId,
            connectedToolkits: session.connectedToolkits
        });
        MOCK_EVENTS.set(cycleSessionId, events);
        const updated = {
            ...session,
            status: 'cycle_running',
            updatedAt: now()
        };
        MOCK_ONBOARDING.set(session.onboardingSessionId, updated);
        return {
            cycleSessionId,
            tenantId: session.tenantId,
            workspaceId: session.workspaceId,
            status: 'running',
            expectedEvents: events.length
        };
    }
    if (method === 'POST' && pathname === '/v1/onboarding/demo-cycle/stream') {
        const cycleSessionId = typeof object?.cycleSessionId === 'string' ? object.cycleSessionId : undefined;
        if (!cycleSessionId) {
            throw new Error('cycleSessionId is required');
        }
        const events = MOCK_EVENTS.get(cycleSessionId);
        if (!events) {
            throw new Error(`cycle session not found: ${cycleSessionId}`);
        }
        for (const [index, event] of events.entries()){
            setTimeout(()=>{
                (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$realtime$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["publishSocketEvent"])(MOCK_WS_URL, `cycle.${cycleSessionId}`, event);
            }, index * 35);
        }
        return {
            ok: true,
            cycleSessionId,
            streamTopic: `cycle.${cycleSessionId}`
        };
    }
    if (method === 'GET' && pathname === '/v1/onboarding/demo-cycle/events') {
        const cycleSessionId = params.get('cycleSessionId');
        if (!cycleSessionId) {
            throw new Error('cycleSessionId is required');
        }
        const events = MOCK_EVENTS.get(cycleSessionId) ?? [];
        return {
            cycleSessionId,
            items: events,
            status: events.some((event)=>event.type === 'completed') ? 'completed' : 'running'
        };
    }
    if (method === 'GET' && pathname === '/v1/billing/usage') {
        return {
            tenantId: scope.tenantId,
            workspaceId: scope.workspaceId,
            planId: 'pro',
            actionsExecuted: 1452,
            goalsCompleted: 24,
            fallbackCount: 61,
            connectionsActive: 8,
            periodStart: '2026-02-01T00:00:00.000Z',
            periodEnd: '2026-02-29T23:59:59.999Z'
        };
    }
    if (method === 'POST' && pathname === '/v1/billing/portal-session') {
        return {
            accepted: true,
            provider: 'stripe',
            sessionId: uid('bps'),
            url: 'https://billing.stripe.com/p/session/mock-session',
            reason: 'Mock portal session created'
        };
    }
    throw new Error(`Mock endpoint not found: ${method} ${pathname}`);
}
function toBody(body) {
    if (body === undefined) {
        return undefined;
    }
    return JSON.stringify(body);
}
class ApiClient {
    options;
    constructor(options = {}){
        this.options = options;
    }
    async request(method, path, body) {
        const config = {
            ...DEFAULT_OPTIONS,
            ...this.options,
            headers: {
                ...DEFAULT_OPTIONS.headers ?? {},
                ...this.options.headers ?? {}
            }
        };
        const isProd = ("TURBOPACK compile-time value", "development") === 'production';
        const useMock = config.mode === 'mock' && !isProd;
        if (useMock) {
            return mockRequest(method, path, body);
        }
        const url = `${config.baseUrl}${path}`;
        let attempt = 0;
        let lastError;
        while(attempt <= config.retries){
            attempt += 1;
            try {
                const response = await withTimeout(fetch(url, {
                    method,
                    headers: {
                        ...body ? {
                            'content-type': 'application/json'
                        } : {},
                        ...config.headers ?? {}
                    },
                    body: toBody(body),
                    credentials: 'include',
                    cache: 'no-store'
                }), config.timeoutMs);
                if (!response.ok) {
                    const maybeJson = await response.json().catch(()=>({
                            message: `${method} ${path} failed with status ${response.status}`
                        }));
                    const message = typeof maybeJson?.message === 'string' ? maybeJson.message : `${method} ${path} failed with status ${response.status}`;
                    throw new Error(message);
                }
                return await response.json();
            } catch (error) {
                lastError = error;
            }
        }
        throw lastError instanceof Error ? lastError : new Error(`${method} ${path} failed`);
    }
    async get(path) {
        return this.request('GET', path);
    }
    async post(path, body) {
        return this.request('POST', path, body);
    }
    async delete(path, body) {
        return this.request('DELETE', path, body);
    }
}
function createApiClient(input) {
    return new ApiClient({
        headers: input?.headers,
        mode: input?.mode
    });
}
async function apiGet(path, options) {
    const client = createApiClient({
        headers: options?.headers
    });
    return client.get(path);
}
async function apiPost(path, body, options) {
    const client = createApiClient({
        headers: options?.headers
    });
    return client.post(path, body);
}
async function apiDelete(path, body, options) {
    const client = createApiClient({
        headers: options?.headers
    });
    return client.delete(path, body);
}
async function fetchDashboard(scope) {
    return apiGet(`/v1/dashboard?tenantId=${encodeURIComponent(scope.tenantId)}&workspaceId=${encodeURIComponent(scope.workspaceId)}`);
}
async function fetchAgents(scope) {
    return apiGet(`/v1/agents?tenantId=${encodeURIComponent(scope.tenantId)}&workspaceId=${encodeURIComponent(scope.workspaceId)}`);
}
async function fetchAutonomy(scope) {
    return apiGet(`/v1/autonomy?tenantId=${encodeURIComponent(scope.tenantId)}&workspaceId=${encodeURIComponent(scope.workspaceId)}`);
}
async function fetchIntegrationOverview(scope) {
    return apiGet(`/v1/integrations/overview?tenantId=${encodeURIComponent(scope.tenantId)}&workspaceId=${encodeURIComponent(scope.workspaceId)}`);
}
async function fetchFallbackSlo(scope) {
    return apiGet(`/v1/integrations/fallback-slo?tenantId=${encodeURIComponent(scope.tenantId)}&workspaceId=${encodeURIComponent(scope.workspaceId)}`);
}
async function fetchWorkspaceUsage(scope) {
    return apiGet(`/v1/billing/usage?tenantId=${encodeURIComponent(scope.tenantId)}&workspaceId=${encodeURIComponent(scope.workspaceId)}`);
}
async function createBillingPortalSession(scope) {
    return apiPost('/v1/billing/portal-session', scope);
}
function buildIntegrationCards(toolkits, connections) {
    return toolkits.map((toolkit)=>{
        const connected = connections.find((connection)=>connection.toolkitSlug === toolkit.slug && (connection.status === 'ACTIVE' || connection.status === 'INITIATED'));
        return {
            ...toolkit,
            connected: Boolean(connected),
            status: connected?.status,
            connectionId: connected?.connectionId
        };
    });
}
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/apps/frontend/store/integrationStore.ts [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "integrationStore",
    ()=>integrationStore,
    "useIntegrationStore",
    ()=>useIntegrationStore
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$zustand$40$5$2e$0$2e$11_$40$types$2b$react$40$19$2e$2$2e$14_react$40$19$2e$2$2e$4$2f$node_modules$2f$zustand$2f$esm$2f$react$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/zustand@5.0.11_@types+react@19.2.14_react@19.2.4/node_modules/zustand/esm/react.mjs [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$zustand$40$5$2e$0$2e$11_$40$types$2b$react$40$19$2e$2$2e$14_react$40$19$2e$2$2e$4$2f$node_modules$2f$zustand$2f$esm$2f$middleware$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/zustand@5.0.11_@types+react@19.2.14_react@19.2.4/node_modules/zustand/esm/middleware.mjs [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$api$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/apps/frontend/lib/api.ts [app-client] (ecmascript)");
'use client';
;
;
;
const api = new __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$api$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["ApiClient"]();
async function refreshForScope(state) {
    const toolkitsResponse = await api.get('/v1/integrations/available-toolkits');
    const connectionsResponse = await api.get(`/v1/integrations/my-connections?tenantId=${encodeURIComponent(state.tenantId)}&workspaceId=${encodeURIComponent(state.workspaceId)}`);
    const customApiKeys = await api.get(`/v1/integrations/custom-api-keys?tenantId=${encodeURIComponent(state.tenantId)}&workspaceId=${encodeURIComponent(state.workspaceId)}`);
    const overview = await api.get(`/v1/integrations/overview?tenantId=${encodeURIComponent(state.tenantId)}&workspaceId=${encodeURIComponent(state.workspaceId)}`);
    return {
        toolkits: toolkitsResponse.items,
        connections: connectionsResponse.items,
        overview: overview.items,
        customApiKeys: customApiKeys.items,
        cards: (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$api$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["buildIntegrationCards"])(toolkitsResponse.items, connectionsResponse.items),
        lastSyncedAt: new Date().toISOString(),
        isLoading: false,
        error: undefined
    };
}
const useIntegrationStore = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$zustand$40$5$2e$0$2e$11_$40$types$2b$react$40$19$2e$2$2e$14_react$40$19$2e$2$2e$4$2f$node_modules$2f$zustand$2f$esm$2f$react$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__["create"])()((0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$zustand$40$5$2e$0$2e$11_$40$types$2b$react$40$19$2e$2$2e$14_react$40$19$2e$2$2e$4$2f$node_modules$2f$zustand$2f$esm$2f$middleware$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__["devtools"])((0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$zustand$40$5$2e$0$2e$11_$40$types$2b$react$40$19$2e$2$2e$14_react$40$19$2e$2$2e$4$2f$node_modules$2f$zustand$2f$esm$2f$middleware$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__["persist"])((set, get)=>({
        tenantId: 'tenant-alpha',
        workspaceId: 'workspace-growth',
        toolkits: [],
        connections: [],
        overview: [],
        customApiKeys: [],
        cards: [],
        isLoading: false,
        error: undefined,
        lastSyncedAt: undefined,
        setScope: (tenantId, workspaceId)=>{
            set({
                tenantId,
                workspaceId
            });
        },
        load: async (tenantId, workspaceId)=>{
            set({
                tenantId,
                workspaceId,
                isLoading: true,
                error: undefined
            });
            try {
                const next = await refreshForScope({
                    ...get(),
                    tenantId,
                    workspaceId
                });
                set(next);
            } catch (error) {
                set({
                    isLoading: false,
                    error: error instanceof Error ? error.message : 'Failed to load integrations'
                });
            }
        },
        initiateConnect: async (toolkitSlug)=>{
            const state = get();
            const initiated = await api.post('/v1/integrations/initiate-connect', {
                tenantId: state.tenantId,
                workspaceId: state.workspaceId,
                toolkitSlug
            });
            const next = await refreshForScope(get());
            set(next);
            return initiated;
        },
        callback: async (connectionId, status = 'success')=>{
            const state = get();
            await api.get(`/v1/integrations/callback?tenantId=${encodeURIComponent(state.tenantId)}&workspaceId=${encodeURIComponent(state.workspaceId)}&connectionId=${encodeURIComponent(connectionId)}&status=${status}`);
            const next = await refreshForScope(get());
            set(next);
        },
        disconnect: async (connectionId)=>{
            const state = get();
            await api.delete('/v1/integrations/disconnect', {
                tenantId: state.tenantId,
                workspaceId: state.workspaceId,
                connectionId
            });
            const next = await refreshForScope(get());
            set(next);
        },
        reconnect: async (input)=>{
            const state = get();
            const payload = {
                tenantId: state.tenantId,
                workspaceId: state.workspaceId
            };
            if (input.toolkitSlug) {
                payload.toolkitSlug = input.toolkitSlug;
            }
            if (input.connectionId) {
                payload.connectionId = input.connectionId;
            }
            const initiated = await api.post('/v1/integrations/reconnect', payload);
            const next = await refreshForScope(get());
            set(next);
            return initiated;
        },
        upsertCustomApiKey: async (input)=>{
            const state = get();
            const record = await api.post('/v1/integrations/custom-api-keys', {
                tenantId: state.tenantId,
                workspaceId: state.workspaceId,
                integrationSlug: input.integrationSlug,
                label: input.label,
                apiKey: input.apiKey
            });
            const next = await refreshForScope(get());
            set(next);
            return record;
        },
        revokeCustomApiKey: async (integrationSlug)=>{
            const state = get();
            await api.delete('/v1/integrations/custom-api-keys', {
                tenantId: state.tenantId,
                workspaceId: state.workspaceId,
                integrationSlug
            });
            const next = await refreshForScope(get());
            set(next);
        },
        exportMcp: async (toolkits)=>{
            const state = get();
            return api.post('/v1/integrations/mcp-export', {
                tenantId: state.tenantId,
                workspaceId: state.workspaceId,
                toolkits
            });
        }
    }), {
    name: 'ao-integration-store',
    partialize: (state)=>({
            tenantId: state.tenantId,
            workspaceId: state.workspaceId,
            cards: state.cards,
            overview: state.overview,
            lastSyncedAt: state.lastSyncedAt
        })
}), {
    name: 'IntegrationStore'
}));
const integrationStore = {
    getState: useIntegrationStore.getState,
    subscribe: useIntegrationStore.subscribe,
    load: async (tenantId, workspaceId)=>useIntegrationStore.getState().load(tenantId, workspaceId),
    initiateConnect: async (toolkitSlug)=>useIntegrationStore.getState().initiateConnect(toolkitSlug),
    callback: async (connectionId, status = 'success')=>useIntegrationStore.getState().callback(connectionId, status),
    disconnect: async (connectionId)=>useIntegrationStore.getState().disconnect(connectionId),
    reconnect: async (input)=>useIntegrationStore.getState().reconnect(input),
    upsertCustomApiKey: async (input)=>useIntegrationStore.getState().upsertCustomApiKey(input),
    revokeCustomApiKey: async (integrationSlug)=>useIntegrationStore.getState().revokeCustomApiKey(integrationSlug),
    exportMcp: async (toolkits)=>useIntegrationStore.getState().exportMcp(toolkits)
};
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/apps/frontend/components/ui/badge.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "Badge",
    ()=>Badge,
    "badgeVariants",
    ()=>badgeVariants
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/next@16.1.6_@babel+core@7.29.0_@opentelemetry+api@1.9.0_react-dom@19.2.4_react@19.2.4__react@19.2.4/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$class$2d$variance$2d$authority$40$0$2e$7$2e$1$2f$node_modules$2f$class$2d$variance$2d$authority$2f$dist$2f$index$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/class-variance-authority@0.7.1/node_modules/class-variance-authority/dist/index.mjs [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$utils$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/apps/frontend/lib/utils.ts [app-client] (ecmascript)");
;
;
;
const badgeVariants = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$class$2d$variance$2d$authority$40$0$2e$7$2e$1$2f$node_modules$2f$class$2d$variance$2d$authority$2f$dist$2f$index$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__["cva"])('inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-wide', {
    variants: {
        variant: {
            default: 'border-transparent bg-[hsl(var(--primary))] text-[hsl(var(--primary-foreground))]',
            secondary: 'border-transparent bg-[hsl(var(--secondary))] text-[hsl(var(--secondary-foreground))]',
            outline: 'border-[hsl(var(--border))] text-[hsl(var(--foreground))] bg-transparent',
            success: 'border-transparent bg-emerald-600/20 text-emerald-300',
            warning: 'border-transparent bg-amber-600/20 text-amber-300',
            danger: 'border-transparent bg-rose-600/20 text-rose-200'
        }
    },
    defaultVariants: {
        variant: 'default'
    }
});
function Badge({ className, variant, ...props }) {
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$utils$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["cn"])(badgeVariants({
            variant
        }), className),
        ...props
    }, void 0, false, {
        fileName: "[project]/apps/frontend/components/ui/badge.tsx",
        lineNumber: 29,
        columnNumber: 10
    }, this);
}
_c = Badge;
;
var _c;
__turbopack_context__.k.register(_c, "Badge");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/apps/frontend/components/ui/card.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "Card",
    ()=>Card,
    "CardContent",
    ()=>CardContent,
    "CardDescription",
    ()=>CardDescription,
    "CardFooter",
    ()=>CardFooter,
    "CardHeader",
    ()=>CardHeader,
    "CardTitle",
    ()=>CardTitle
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/next@16.1.6_@babel+core@7.29.0_@opentelemetry+api@1.9.0_react-dom@19.2.4_react@19.2.4__react@19.2.4/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/next@16.1.6_@babel+core@7.29.0_@opentelemetry+api@1.9.0_react-dom@19.2.4_react@19.2.4__react@19.2.4/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$utils$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/apps/frontend/lib/utils.ts [app-client] (ecmascript)");
;
;
;
const Card = /*#__PURE__*/ __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["forwardRef"](_c = ({ className, ...props }, ref)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        ref: ref,
        className: (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$utils$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["cn"])('rounded-xl border border-[hsl(var(--border))] bg-[hsl(var(--card))/0.96] text-[hsl(var(--card-foreground))] shadow-sm backdrop-blur', className),
        ...props
    }, void 0, false, {
        fileName: "[project]/apps/frontend/components/ui/card.tsx",
        lineNumber: 6,
        columnNumber: 5
    }, ("TURBOPACK compile-time value", void 0)));
_c1 = Card;
Card.displayName = 'Card';
const CardHeader = /*#__PURE__*/ __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["forwardRef"](_c2 = ({ className, ...props }, ref)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        ref: ref,
        className: (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$utils$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["cn"])('flex flex-col gap-1.5 p-5', className),
        ...props
    }, void 0, false, {
        fileName: "[project]/apps/frontend/components/ui/card.tsx",
        lineNumber: 19,
        columnNumber: 37
    }, ("TURBOPACK compile-time value", void 0)));
_c3 = CardHeader;
CardHeader.displayName = 'CardHeader';
const CardTitle = /*#__PURE__*/ __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["forwardRef"](_c4 = ({ className, ...props }, ref)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h3", {
        ref: ref,
        className: (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$utils$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["cn"])('text-lg font-semibold leading-none tracking-tight', className),
        ...props
    }, void 0, false, {
        fileName: "[project]/apps/frontend/components/ui/card.tsx",
        lineNumber: 24,
        columnNumber: 37
    }, ("TURBOPACK compile-time value", void 0)));
_c5 = CardTitle;
CardTitle.displayName = 'CardTitle';
const CardDescription = /*#__PURE__*/ __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["forwardRef"](_c6 = ({ className, ...props }, ref)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
        ref: ref,
        className: (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$utils$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["cn"])('text-sm text-[hsl(var(--muted-foreground))]', className),
        ...props
    }, void 0, false, {
        fileName: "[project]/apps/frontend/components/ui/card.tsx",
        lineNumber: 29,
        columnNumber: 37
    }, ("TURBOPACK compile-time value", void 0)));
_c7 = CardDescription;
CardDescription.displayName = 'CardDescription';
const CardContent = /*#__PURE__*/ __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["forwardRef"](_c8 = ({ className, ...props }, ref)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        ref: ref,
        className: (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$utils$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["cn"])('p-5 pt-0', className),
        ...props
    }, void 0, false, {
        fileName: "[project]/apps/frontend/components/ui/card.tsx",
        lineNumber: 34,
        columnNumber: 37
    }, ("TURBOPACK compile-time value", void 0)));
_c9 = CardContent;
CardContent.displayName = 'CardContent';
const CardFooter = /*#__PURE__*/ __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["forwardRef"](_c10 = ({ className, ...props }, ref)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        ref: ref,
        className: (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$utils$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["cn"])('flex items-center p-5 pt-0', className),
        ...props
    }, void 0, false, {
        fileName: "[project]/apps/frontend/components/ui/card.tsx",
        lineNumber: 39,
        columnNumber: 37
    }, ("TURBOPACK compile-time value", void 0)));
_c11 = CardFooter;
CardFooter.displayName = 'CardFooter';
;
var _c, _c1, _c2, _c3, _c4, _c5, _c6, _c7, _c8, _c9, _c10, _c11;
__turbopack_context__.k.register(_c, "Card$React.forwardRef");
__turbopack_context__.k.register(_c1, "Card");
__turbopack_context__.k.register(_c2, "CardHeader$React.forwardRef");
__turbopack_context__.k.register(_c3, "CardHeader");
__turbopack_context__.k.register(_c4, "CardTitle$React.forwardRef");
__turbopack_context__.k.register(_c5, "CardTitle");
__turbopack_context__.k.register(_c6, "CardDescription$React.forwardRef");
__turbopack_context__.k.register(_c7, "CardDescription");
__turbopack_context__.k.register(_c8, "CardContent$React.forwardRef");
__turbopack_context__.k.register(_c9, "CardContent");
__turbopack_context__.k.register(_c10, "CardFooter$React.forwardRef");
__turbopack_context__.k.register(_c11, "CardFooter");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/apps/frontend/components/ui/input.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "Input",
    ()=>Input
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/next@16.1.6_@babel+core@7.29.0_@opentelemetry+api@1.9.0_react-dom@19.2.4_react@19.2.4__react@19.2.4/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/next@16.1.6_@babel+core@7.29.0_@opentelemetry+api@1.9.0_react-dom@19.2.4_react@19.2.4__react@19.2.4/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$utils$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/apps/frontend/lib/utils.ts [app-client] (ecmascript)");
;
;
;
const Input = /*#__PURE__*/ __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["forwardRef"](_c = ({ className, type, ...props }, ref)=>{
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("input", {
        type: type,
        className: (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$utils$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["cn"])('flex h-10 w-full rounded-md border border-[hsl(var(--input))] bg-transparent px-3 py-2 text-sm ring-offset-[hsl(var(--background))] placeholder:text-[hsl(var(--muted-foreground))] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--ring))] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50', className),
        ref: ref,
        ...props
    }, void 0, false, {
        fileName: "[project]/apps/frontend/components/ui/input.tsx",
        lineNumber: 7,
        columnNumber: 7
    }, ("TURBOPACK compile-time value", void 0));
});
_c1 = Input;
Input.displayName = 'Input';
;
var _c, _c1;
__turbopack_context__.k.register(_c, "Input$React.forwardRef");
__turbopack_context__.k.register(_c1, "Input");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/apps/frontend/components/ui/label.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "Label",
    ()=>Label
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/next@16.1.6_@babel+core@7.29.0_@opentelemetry+api@1.9.0_react-dom@19.2.4_react@19.2.4__react@19.2.4/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/next@16.1.6_@babel+core@7.29.0_@opentelemetry+api@1.9.0_react-dom@19.2.4_react@19.2.4__react@19.2.4/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f40$radix$2d$ui$2b$react$2d$label$40$2$2e$1$2e$8_$40$types$2b$react$2d$dom$40$19$2e$2$2e$3_$40$types$2b$react$40$19$2e$2$2e$14_$5f40$types$2b$react$40$19$2e$2$2e$1_2ks2id3fle6pitluldk7742uui$2f$node_modules$2f40$radix$2d$ui$2f$react$2d$label$2f$dist$2f$index$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/@radix-ui+react-label@2.1.8_@types+react-dom@19.2.3_@types+react@19.2.14__@types+react@19.2.1_2ks2id3fle6pitluldk7742uui/node_modules/@radix-ui/react-label/dist/index.mjs [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$utils$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/apps/frontend/lib/utils.ts [app-client] (ecmascript)");
;
;
;
;
const Label = /*#__PURE__*/ __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["forwardRef"](_c = ({ className, ...props }, ref)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f40$radix$2d$ui$2b$react$2d$label$40$2$2e$1$2e$8_$40$types$2b$react$2d$dom$40$19$2e$2$2e$3_$40$types$2b$react$40$19$2e$2$2e$14_$5f40$types$2b$react$40$19$2e$2$2e$1_2ks2id3fle6pitluldk7742uui$2f$node_modules$2f40$radix$2d$ui$2f$react$2d$label$2f$dist$2f$index$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Root"], {
        ref: ref,
        className: (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$utils$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["cn"])('text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70', className),
        ...props
    }, void 0, false, {
        fileName: "[project]/apps/frontend/components/ui/label.tsx",
        lineNumber: 9,
        columnNumber: 3
    }, ("TURBOPACK compile-time value", void 0)));
_c1 = Label;
Label.displayName = __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f40$radix$2d$ui$2b$react$2d$label$40$2$2e$1$2e$8_$40$types$2b$react$2d$dom$40$19$2e$2$2e$3_$40$types$2b$react$40$19$2e$2$2e$14_$5f40$types$2b$react$40$19$2e$2$2e$1_2ks2id3fle6pitluldk7742uui$2f$node_modules$2f40$radix$2d$ui$2f$react$2d$label$2f$dist$2f$index$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Root"].displayName;
;
var _c, _c1;
__turbopack_context__.k.register(_c, "Label$React.forwardRef");
__turbopack_context__.k.register(_c1, "Label");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/apps/frontend/components/integrations/integrations-client.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "IntegrationsClient",
    ()=>IntegrationsClient
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/next@16.1.6_@babel+core@7.29.0_@opentelemetry+api@1.9.0_react-dom@19.2.4_react@19.2.4__react@19.2.4/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/next@16.1.6_@babel+core@7.29.0_@opentelemetry+api@1.9.0_react-dom@19.2.4_react@19.2.4__react@19.2.4/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$react$2d$hook$2d$form$40$7$2e$71$2e$2_react$40$19$2e$2$2e$4$2f$node_modules$2f$react$2d$hook$2d$form$2f$dist$2f$index$2e$esm$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/react-hook-form@7.71.2_react@19.2.4/node_modules/react-hook-form/dist/index.esm.mjs [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$zod$40$3$2e$25$2e$76$2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/zod@3.25.76/node_modules/zod/v3/external.js [app-client] (ecmascript) <export * as z>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f40$hookform$2b$resolvers$40$3$2e$10$2e$0_react$2d$hook$2d$form$40$7$2e$71$2e$2_react$40$19$2e$2$2e$4_$2f$node_modules$2f40$hookform$2f$resolvers$2f$zod$2f$dist$2f$zod$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/@hookform+resolvers@3.10.0_react-hook-form@7.71.2_react@19.2.4_/node_modules/@hookform/resolvers/zod/dist/zod.mjs [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$sonner$40$2$2e$0$2e$7_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$sonner$2f$dist$2f$index$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/sonner@2.0.7_react-dom@19.2.4_react@19.2.4__react@19.2.4/node_modules/sonner/dist/index.mjs [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$lucide$2d$react$40$0$2e$487$2e$0_react$40$19$2e$2$2e$4$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$refresh$2d$ccw$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__RefreshCcw$3e$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/lucide-react@0.487.0_react@19.2.4/node_modules/lucide-react/dist/esm/icons/refresh-ccw.js [app-client] (ecmascript) <export default as RefreshCcw>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$lucide$2d$react$40$0$2e$487$2e$0_react$40$19$2e$2$2e$4$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$unplug$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Unplug$3e$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/lucide-react@0.487.0_react@19.2.4/node_modules/lucide-react/dist/esm/icons/unplug.js [app-client] (ecmascript) <export default as Unplug>");
var __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$store$2f$integrationStore$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/apps/frontend/store/integrationStore.ts [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$components$2f$ui$2f$badge$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/apps/frontend/components/ui/badge.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$components$2f$ui$2f$button$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/apps/frontend/components/ui/button.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$components$2f$ui$2f$card$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/apps/frontend/components/ui/card.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$components$2f$ui$2f$input$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/apps/frontend/components/ui/input.tsx [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$components$2f$ui$2f$label$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/apps/frontend/components/ui/label.tsx [app-client] (ecmascript)");
;
var _s = __turbopack_context__.k.signature();
'use client';
;
;
;
;
;
;
;
;
;
;
;
;
const customApiKeySchema = __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$zod$40$3$2e$25$2e$76$2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].object({
    integrationSlug: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$zod$40$3$2e$25$2e$76$2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].string().min(2),
    label: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$zod$40$3$2e$25$2e$76$2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].string().min(2),
    apiKey: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$zod$40$3$2e$25$2e$76$2f$node_modules$2f$zod$2f$v3$2f$external$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__$2a$__as__z$3e$__["z"].string().min(8)
});
function statusVariant(status) {
    if (!status) {
        return 'secondary';
    }
    if (status === 'ACTIVE') {
        return 'success';
    }
    if (status === 'INITIATED') {
        return 'warning';
    }
    if (status === 'FAILED' || status === 'EXPIRED') {
        return 'danger';
    }
    return 'secondary';
}
function IntegrationsClient({ tenantId, workspaceId }) {
    _s();
    const { cards, isLoading, load, initiateConnect, disconnect, reconnect, upsertCustomApiKey, customApiKeys, connections } = (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$store$2f$integrationStore$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useIntegrationStore"])();
    const form = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$react$2d$hook$2d$form$40$7$2e$71$2e$2_react$40$19$2e$2$2e$4$2f$node_modules$2f$react$2d$hook$2d$form$2f$dist$2f$index$2e$esm$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useForm"])({
        resolver: (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f40$hookform$2b$resolvers$40$3$2e$10$2e$0_react$2d$hook$2d$form$40$7$2e$71$2e$2_react$40$19$2e$2$2e$4_$2f$node_modules$2f40$hookform$2f$resolvers$2f$zod$2f$dist$2f$zod$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__["zodResolver"])(customApiKeySchema),
        defaultValues: {
            integrationSlug: 'internal_erp',
            label: 'Internal ERP',
            apiKey: 'sk_live_...'
        }
    });
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "IntegrationsClient.useEffect": ()=>{
            void load(tenantId, workspaceId);
        }
    }["IntegrationsClient.useEffect"], [
        load,
        tenantId,
        workspaceId
    ]);
    async function connectToolkit(toolkitSlug) {
        const initiated = await initiateConnect(toolkitSlug);
        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$sonner$40$2$2e$0$2e$7_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$sonner$2f$dist$2f$index$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__["toast"].success(`Connect initiated for ${toolkitSlug}`);
        if (initiated.redirectUrl) {
            window.open(initiated.redirectUrl, '_blank', 'noopener,noreferrer');
        }
    }
    async function onSubmit(values) {
        await upsertCustomApiKey(values);
        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$sonner$40$2$2e$0$2e$7_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$sonner$2f$dist$2f$index$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__["toast"].success('Custom API key saved');
    }
    const activeCount = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useMemo"])({
        "IntegrationsClient.useMemo[activeCount]": ()=>connections.filter({
                "IntegrationsClient.useMemo[activeCount]": (item)=>item.status === 'ACTIVE'
            }["IntegrationsClient.useMemo[activeCount]"]).length
    }["IntegrationsClient.useMemo[activeCount]"], [
        connections
    ]);
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: "space-y-4",
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
            className: "grid gap-4 lg:grid-cols-[2fr,1fr]",
            children: [
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$components$2f$ui$2f$card$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Card"], {
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$components$2f$ui$2f$card$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["CardHeader"], {
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$components$2f$ui$2f$card$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["CardTitle"], {
                                    children: "Available Toolkits"
                                }, void 0, false, {
                                    fileName: "[project]/apps/frontend/components/integrations/integrations-client.tsx",
                                    lineNumber: 95,
                                    columnNumber: 13
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$components$2f$ui$2f$card$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["CardDescription"], {
                                    children: "Connect, reconnect, or disconnect tenant-scoped apps."
                                }, void 0, false, {
                                    fileName: "[project]/apps/frontend/components/integrations/integrations-client.tsx",
                                    lineNumber: 96,
                                    columnNumber: 13
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/apps/frontend/components/integrations/integrations-client.tsx",
                            lineNumber: 94,
                            columnNumber: 11
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$components$2f$ui$2f$card$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["CardContent"], {
                            children: [
                                isLoading ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                    className: "text-sm text-[hsl(var(--muted-foreground))]",
                                    children: "Loading integrations..."
                                }, void 0, false, {
                                    fileName: "[project]/apps/frontend/components/integrations/integrations-client.tsx",
                                    lineNumber: 99,
                                    columnNumber: 26
                                }, this) : null,
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "grid gap-3 md:grid-cols-2 xl:grid-cols-3",
                                    children: cards.map((card)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                            className: "space-y-3 rounded-lg border border-[hsl(var(--border))] p-3",
                                            children: [
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                    className: "flex items-start justify-between gap-2",
                                                    children: [
                                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                            children: [
                                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                                    className: "font-medium",
                                                                    children: card.name
                                                                }, void 0, false, {
                                                                    fileName: "[project]/apps/frontend/components/integrations/integrations-client.tsx",
                                                                    lineNumber: 105,
                                                                    columnNumber: 23
                                                                }, this),
                                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                                                    className: "text-xs text-[hsl(var(--muted-foreground))]",
                                                                    children: card.slug
                                                                }, void 0, false, {
                                                                    fileName: "[project]/apps/frontend/components/integrations/integrations-client.tsx",
                                                                    lineNumber: 106,
                                                                    columnNumber: 23
                                                                }, this)
                                                            ]
                                                        }, void 0, true, {
                                                            fileName: "[project]/apps/frontend/components/integrations/integrations-client.tsx",
                                                            lineNumber: 104,
                                                            columnNumber: 21
                                                        }, this),
                                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$components$2f$ui$2f$badge$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Badge"], {
                                                            variant: statusVariant(card.status),
                                                            children: card.status ?? 'DISCONNECTED'
                                                        }, void 0, false, {
                                                            fileName: "[project]/apps/frontend/components/integrations/integrations-client.tsx",
                                                            lineNumber: 108,
                                                            columnNumber: 21
                                                        }, this)
                                                    ]
                                                }, void 0, true, {
                                                    fileName: "[project]/apps/frontend/components/integrations/integrations-client.tsx",
                                                    lineNumber: 103,
                                                    columnNumber: 19
                                                }, this),
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                                    className: "flex flex-wrap gap-2",
                                                    children: !card.connected ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$components$2f$ui$2f$button$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Button"], {
                                                        size: "sm",
                                                        onClick: ()=>void connectToolkit(card.slug),
                                                        children: "Connect"
                                                    }, void 0, false, {
                                                        fileName: "[project]/apps/frontend/components/integrations/integrations-client.tsx",
                                                        lineNumber: 113,
                                                        columnNumber: 23
                                                    }, this) : /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Fragment"], {
                                                        children: [
                                                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$components$2f$ui$2f$button$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Button"], {
                                                                size: "sm",
                                                                variant: "outline",
                                                                onClick: ()=>void reconnect({
                                                                        toolkitSlug: card.slug
                                                                    }),
                                                                children: [
                                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$lucide$2d$react$40$0$2e$487$2e$0_react$40$19$2e$2$2e$4$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$refresh$2d$ccw$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__RefreshCcw$3e$__["RefreshCcw"], {
                                                                        className: "mr-1 size-3"
                                                                    }, void 0, false, {
                                                                        fileName: "[project]/apps/frontend/components/integrations/integrations-client.tsx",
                                                                        lineNumber: 117,
                                                                        columnNumber: 27
                                                                    }, this),
                                                                    " Reconnect"
                                                                ]
                                                            }, void 0, true, {
                                                                fileName: "[project]/apps/frontend/components/integrations/integrations-client.tsx",
                                                                lineNumber: 116,
                                                                columnNumber: 25
                                                            }, this),
                                                            card.connectionId ? /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$components$2f$ui$2f$button$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Button"], {
                                                                size: "sm",
                                                                variant: "outline",
                                                                onClick: ()=>void disconnect(card.connectionId),
                                                                children: [
                                                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$lucide$2d$react$40$0$2e$487$2e$0_react$40$19$2e$2$2e$4$2f$node_modules$2f$lucide$2d$react$2f$dist$2f$esm$2f$icons$2f$unplug$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__$3c$export__default__as__Unplug$3e$__["Unplug"], {
                                                                        className: "mr-1 size-3"
                                                                    }, void 0, false, {
                                                                        fileName: "[project]/apps/frontend/components/integrations/integrations-client.tsx",
                                                                        lineNumber: 121,
                                                                        columnNumber: 29
                                                                    }, this),
                                                                    " Disconnect"
                                                                ]
                                                            }, void 0, true, {
                                                                fileName: "[project]/apps/frontend/components/integrations/integrations-client.tsx",
                                                                lineNumber: 120,
                                                                columnNumber: 27
                                                            }, this) : null
                                                        ]
                                                    }, void 0, true)
                                                }, void 0, false, {
                                                    fileName: "[project]/apps/frontend/components/integrations/integrations-client.tsx",
                                                    lineNumber: 111,
                                                    columnNumber: 19
                                                }, this)
                                            ]
                                        }, card.slug, true, {
                                            fileName: "[project]/apps/frontend/components/integrations/integrations-client.tsx",
                                            lineNumber: 102,
                                            columnNumber: 17
                                        }, this))
                                }, void 0, false, {
                                    fileName: "[project]/apps/frontend/components/integrations/integrations-client.tsx",
                                    lineNumber: 100,
                                    columnNumber: 13
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/apps/frontend/components/integrations/integrations-client.tsx",
                            lineNumber: 98,
                            columnNumber: 11
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/apps/frontend/components/integrations/integrations-client.tsx",
                    lineNumber: 93,
                    columnNumber: 9
                }, this),
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$components$2f$ui$2f$card$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Card"], {
                    children: [
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$components$2f$ui$2f$card$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["CardHeader"], {
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$components$2f$ui$2f$card$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["CardTitle"], {
                                    children: "Custom API Keys"
                                }, void 0, false, {
                                    fileName: "[project]/apps/frontend/components/integrations/integrations-client.tsx",
                                    lineNumber: 135,
                                    columnNumber: 13
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$components$2f$ui$2f$card$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["CardDescription"], {
                                    children: "For non-Composio providers."
                                }, void 0, false, {
                                    fileName: "[project]/apps/frontend/components/integrations/integrations-client.tsx",
                                    lineNumber: 136,
                                    columnNumber: 13
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/apps/frontend/components/integrations/integrations-client.tsx",
                            lineNumber: 134,
                            columnNumber: 11
                        }, this),
                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$components$2f$ui$2f$card$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["CardContent"], {
                            className: "space-y-4",
                            children: [
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("form", {
                                    className: "space-y-3",
                                    onSubmit: form.handleSubmit(onSubmit),
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                            className: "space-y-1",
                                            children: [
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$components$2f$ui$2f$label$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Label"], {
                                                    htmlFor: "integrationSlug",
                                                    children: "Integration Slug"
                                                }, void 0, false, {
                                                    fileName: "[project]/apps/frontend/components/integrations/integrations-client.tsx",
                                                    lineNumber: 141,
                                                    columnNumber: 17
                                                }, this),
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$components$2f$ui$2f$input$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Input"], {
                                                    id: "integrationSlug",
                                                    ...form.register('integrationSlug')
                                                }, void 0, false, {
                                                    fileName: "[project]/apps/frontend/components/integrations/integrations-client.tsx",
                                                    lineNumber: 142,
                                                    columnNumber: 17
                                                }, this)
                                            ]
                                        }, void 0, true, {
                                            fileName: "[project]/apps/frontend/components/integrations/integrations-client.tsx",
                                            lineNumber: 140,
                                            columnNumber: 15
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                            className: "space-y-1",
                                            children: [
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$components$2f$ui$2f$label$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Label"], {
                                                    htmlFor: "label",
                                                    children: "Label"
                                                }, void 0, false, {
                                                    fileName: "[project]/apps/frontend/components/integrations/integrations-client.tsx",
                                                    lineNumber: 145,
                                                    columnNumber: 17
                                                }, this),
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$components$2f$ui$2f$input$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Input"], {
                                                    id: "label",
                                                    ...form.register('label')
                                                }, void 0, false, {
                                                    fileName: "[project]/apps/frontend/components/integrations/integrations-client.tsx",
                                                    lineNumber: 146,
                                                    columnNumber: 17
                                                }, this)
                                            ]
                                        }, void 0, true, {
                                            fileName: "[project]/apps/frontend/components/integrations/integrations-client.tsx",
                                            lineNumber: 144,
                                            columnNumber: 15
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                            className: "space-y-1",
                                            children: [
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$components$2f$ui$2f$label$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Label"], {
                                                    htmlFor: "apiKey",
                                                    children: "API Key"
                                                }, void 0, false, {
                                                    fileName: "[project]/apps/frontend/components/integrations/integrations-client.tsx",
                                                    lineNumber: 149,
                                                    columnNumber: 17
                                                }, this),
                                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$components$2f$ui$2f$input$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Input"], {
                                                    id: "apiKey",
                                                    type: "password",
                                                    ...form.register('apiKey')
                                                }, void 0, false, {
                                                    fileName: "[project]/apps/frontend/components/integrations/integrations-client.tsx",
                                                    lineNumber: 150,
                                                    columnNumber: 17
                                                }, this)
                                            ]
                                        }, void 0, true, {
                                            fileName: "[project]/apps/frontend/components/integrations/integrations-client.tsx",
                                            lineNumber: 148,
                                            columnNumber: 15
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$components$2f$ui$2f$button$2e$tsx__$5b$app$2d$client$5d$__$28$ecmascript$29$__["Button"], {
                                            type: "submit",
                                            disabled: form.formState.isSubmitting,
                                            children: "Save Key"
                                        }, void 0, false, {
                                            fileName: "[project]/apps/frontend/components/integrations/integrations-client.tsx",
                                            lineNumber: 152,
                                            columnNumber: 15
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/apps/frontend/components/integrations/integrations-client.tsx",
                                    lineNumber: 139,
                                    columnNumber: 13
                                }, this),
                                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                                    className: "space-y-2 text-xs text-[hsl(var(--muted-foreground))]",
                                    children: [
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                            children: [
                                                "Active connections: ",
                                                activeCount
                                            ]
                                        }, void 0, true, {
                                            fileName: "[project]/apps/frontend/components/integrations/integrations-client.tsx",
                                            lineNumber: 156,
                                            columnNumber: 15
                                        }, this),
                                        /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("p", {
                                            children: [
                                                "Stored keys: ",
                                                customApiKeys.length
                                            ]
                                        }, void 0, true, {
                                            fileName: "[project]/apps/frontend/components/integrations/integrations-client.tsx",
                                            lineNumber: 157,
                                            columnNumber: 15
                                        }, this)
                                    ]
                                }, void 0, true, {
                                    fileName: "[project]/apps/frontend/components/integrations/integrations-client.tsx",
                                    lineNumber: 155,
                                    columnNumber: 13
                                }, this)
                            ]
                        }, void 0, true, {
                            fileName: "[project]/apps/frontend/components/integrations/integrations-client.tsx",
                            lineNumber: 138,
                            columnNumber: 11
                        }, this)
                    ]
                }, void 0, true, {
                    fileName: "[project]/apps/frontend/components/integrations/integrations-client.tsx",
                    lineNumber: 133,
                    columnNumber: 9
                }, this)
            ]
        }, void 0, true, {
            fileName: "[project]/apps/frontend/components/integrations/integrations-client.tsx",
            lineNumber: 92,
            columnNumber: 7
        }, this)
    }, void 0, false, {
        fileName: "[project]/apps/frontend/components/integrations/integrations-client.tsx",
        lineNumber: 91,
        columnNumber: 5
    }, this);
}
_s(IntegrationsClient, "oBvttvMBpW7txYw0JQa6ODzmxUc=", false, function() {
    return [
        __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$store$2f$integrationStore$2e$ts__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useIntegrationStore"],
        __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$react$2d$hook$2d$form$40$7$2e$71$2e$2_react$40$19$2e$2$2e$4$2f$node_modules$2f$react$2d$hook$2d$form$2f$dist$2f$index$2e$esm$2e$mjs__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useForm"]
    ];
});
_c = IntegrationsClient;
var _c;
__turbopack_context__.k.register(_c, "IntegrationsClient");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
]);

//# sourceMappingURL=apps_frontend_931ac350._.js.map