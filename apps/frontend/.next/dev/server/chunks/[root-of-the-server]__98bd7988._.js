module.exports = [
"[externals]/next/dist/compiled/next-server/app-route-turbo.runtime.dev.js [external] (next/dist/compiled/next-server/app-route-turbo.runtime.dev.js, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("next/dist/compiled/next-server/app-route-turbo.runtime.dev.js", () => require("next/dist/compiled/next-server/app-route-turbo.runtime.dev.js"));

module.exports = mod;
}),
"[externals]/next/dist/compiled/next-server/app-page-turbo.runtime.dev.js [external] (next/dist/compiled/next-server/app-page-turbo.runtime.dev.js, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("next/dist/compiled/next-server/app-page-turbo.runtime.dev.js", () => require("next/dist/compiled/next-server/app-page-turbo.runtime.dev.js"));

module.exports = mod;
}),
"[externals]/next/dist/server/app-render/work-unit-async-storage.external.js [external] (next/dist/server/app-render/work-unit-async-storage.external.js, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("next/dist/server/app-render/work-unit-async-storage.external.js", () => require("next/dist/server/app-render/work-unit-async-storage.external.js"));

module.exports = mod;
}),
"[externals]/next/dist/server/app-render/work-async-storage.external.js [external] (next/dist/server/app-render/work-async-storage.external.js, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("next/dist/server/app-render/work-async-storage.external.js", () => require("next/dist/server/app-render/work-async-storage.external.js"));

module.exports = mod;
}),
"[externals]/next/dist/shared/lib/no-fallback-error.external.js [external] (next/dist/shared/lib/no-fallback-error.external.js, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("next/dist/shared/lib/no-fallback-error.external.js", () => require("next/dist/shared/lib/no-fallback-error.external.js"));

module.exports = mod;
}),
"[externals]/node:crypto [external] (node:crypto, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("node:crypto", () => require("node:crypto"));

module.exports = mod;
}),
"[project]/packages/gateway-middleware/src/auth.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "authenticateRequest",
    ()=>authenticateRequest,
    "authorizeRequest",
    ()=>authorizeRequest,
    "enforceRoles",
    ()=>enforceRoles,
    "enforceScope",
    ()=>enforceScope,
    "extractBearerToken",
    ()=>extractBearerToken,
    "signJwtHs256",
    ()=>signJwtHs256,
    "verifyJwtHs256",
    ()=>verifyJwtHs256
]);
var __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$crypto__$5b$external$5d$__$28$node$3a$crypto$2c$__cjs$29$__ = __turbopack_context__.i("[externals]/node:crypto [external] (node:crypto, cjs)");
;
const DEFAULT_CLOCK_SKEW_SEC = 60;
function base64UrlEncode(value) {
    return Buffer.from(value, 'utf8').toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}
function base64UrlDecode(value) {
    const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
    const padLength = (4 - normalized.length % 4) % 4;
    const padded = `${normalized}${'='.repeat(padLength)}`;
    return Buffer.from(padded, 'base64').toString('utf8');
}
function parseTokenParts(token) {
    const parts = token.split('.');
    if (parts.length !== 3) {
        throw new Error('Invalid JWT format');
    }
    const [encodedHeader, encodedPayload, signature] = parts;
    const header = JSON.parse(base64UrlDecode(encodedHeader));
    const payload = JSON.parse(base64UrlDecode(encodedPayload));
    return {
        header,
        payload,
        signature,
        signingInput: `${encodedHeader}.${encodedPayload}`
    };
}
function hmacSha256(input, secret) {
    return (0, __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$crypto__$5b$external$5d$__$28$node$3a$crypto$2c$__cjs$29$__["createHmac"])('sha256', secret).update(input).digest('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}
function signJwtHs256(payload, secret) {
    const header = {
        alg: 'HS256',
        typ: 'JWT'
    };
    const encodedHeader = base64UrlEncode(JSON.stringify(header));
    const encodedPayload = base64UrlEncode(JSON.stringify(payload));
    const signingInput = `${encodedHeader}.${encodedPayload}`;
    const signature = hmacSha256(signingInput, secret);
    return `${signingInput}.${signature}`;
}
function normalizeClaims(payload) {
    const tenantId = String(payload.tenantId ?? payload.tenant_id ?? '');
    const workspaceId = String(payload.workspaceId ?? payload.workspace_id ?? '');
    const sub = String(payload.sub ?? '');
    const rolesRaw = payload.roles;
    const roles = Array.isArray(rolesRaw) ? rolesRaw.map((role)=>String(role)) : [];
    if (!sub || !tenantId || !workspaceId) {
        throw new Error('Missing required claims: sub, tenantId/workspaceId');
    }
    return {
        ...payload,
        sub,
        tenantId,
        workspaceId,
        roles,
        iat: typeof payload.iat === 'number' ? payload.iat : undefined,
        exp: typeof payload.exp === 'number' ? payload.exp : undefined
    };
}
function verifyJwtHs256(token, secret, options) {
    const { header, payload, signature, signingInput } = parseTokenParts(token);
    if (header.alg !== 'HS256') {
        throw new Error(`Unsupported JWT alg: ${header.alg}`);
    }
    const expected = hmacSha256(signingInput, secret);
    const expectedBuffer = Buffer.from(expected);
    const actualBuffer = Buffer.from(signature);
    if (expectedBuffer.length !== actualBuffer.length || !(0, __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$crypto__$5b$external$5d$__$28$node$3a$crypto$2c$__cjs$29$__["timingSafeEqual"])(expectedBuffer, actualBuffer)) {
        throw new Error('Invalid JWT signature');
    }
    const claims = normalizeClaims(payload);
    const nowSec = options?.nowSec ?? Math.floor(Date.now() / 1000);
    const clockSkewSec = options?.clockSkewSec ?? DEFAULT_CLOCK_SKEW_SEC;
    if (typeof claims.exp === 'number' && nowSec > claims.exp + clockSkewSec) {
        throw new Error('JWT expired');
    }
    return claims;
}
function extractBearerToken(headers) {
    const authHeader = headers.authorization ?? headers.Authorization;
    if (!authHeader) {
        return undefined;
    }
    const [scheme, token] = authHeader.split(' ');
    if (!scheme || !token || scheme.toLowerCase() !== 'bearer') {
        return undefined;
    }
    return token.trim();
}
function authenticateRequest(headers, secret) {
    const token = extractBearerToken(headers);
    if (!token) {
        return {
            allowed: false,
            status: 401,
            reason: 'Missing bearer token'
        };
    }
    try {
        const claims = verifyJwtHs256(token, secret);
        return {
            allowed: true,
            status: 200,
            reason: 'Authenticated',
            context: {
                token,
                claims
            }
        };
    } catch (error) {
        return {
            allowed: false,
            status: 401,
            reason: error instanceof Error ? error.message : 'Invalid token'
        };
    }
}
function enforceScope(context, requirement) {
    if (context.claims.tenantId !== requirement.tenantId) {
        return {
            allowed: false,
            status: 403,
            reason: 'Tenant claim does not match target scope'
        };
    }
    if (context.claims.workspaceId !== requirement.workspaceId) {
        return {
            allowed: false,
            status: 403,
            reason: 'Workspace claim does not match target scope'
        };
    }
    return {
        allowed: true,
        status: 200,
        reason: 'Scope check passed',
        context
    };
}
function enforceRoles(context, requiredRoles) {
    const missingRoles = requiredRoles.filter((role)=>!context.claims.roles.includes(role));
    if (missingRoles.length > 0) {
        return {
            allowed: false,
            status: 403,
            reason: `Missing required roles: ${missingRoles.join(', ')}`
        };
    }
    return {
        allowed: true,
        status: 200,
        reason: 'Role check passed',
        context
    };
}
function authorizeRequest(input) {
    const auth = authenticateRequest(input.headers, input.secret);
    if (!auth.allowed || !auth.context) {
        return auth;
    }
    const scopeDecision = enforceScope(auth.context, {
        tenantId: input.requirement.tenantId,
        workspaceId: input.requirement.workspaceId
    });
    if (!scopeDecision.allowed || !scopeDecision.context) {
        return scopeDecision;
    }
    const requiredRoles = input.requirement.requiredRoles ?? [];
    if (requiredRoles.length === 0) {
        return scopeDecision;
    }
    return enforceRoles(scopeDecision.context, requiredRoles);
}
}),
"[project]/packages/gateway-middleware/src/middleware.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "enforceGatewayRequest",
    ()=>enforceGatewayRequest
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$gateway$2d$middleware$2f$src$2f$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/gateway-middleware/src/auth.ts [app-route] (ecmascript)");
;
function enforceGatewayRequest(request, secret) {
    const decision = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$gateway$2d$middleware$2f$src$2f$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["authorizeRequest"])({
        headers: request.headers,
        secret,
        requirement: {
            tenantId: request.tenantId,
            workspaceId: request.workspaceId,
            requiredRoles: request.requiredRoles
        }
    });
    if (!decision.allowed || !decision.context) {
        return {
            status: decision.status,
            allowed: false,
            reason: decision.reason
        };
    }
    return {
        status: 200,
        allowed: true,
        reason: 'Gateway authorization successful',
        claims: decision.context.claims,
        forwardedHeaders: {
            'x-auth-sub': decision.context.claims.sub,
            'x-tenant-id': decision.context.claims.tenantId,
            'x-workspace-id': decision.context.claims.workspaceId,
            'x-auth-roles': decision.context.claims.roles.join(',')
        }
    };
}
}),
"[project]/packages/gateway-middleware/src/index.ts [app-route] (ecmascript) <locals>", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([]);
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$gateway$2d$middleware$2f$src$2f$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/gateway-middleware/src/auth.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$gateway$2d$middleware$2f$src$2f$middleware$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/gateway-middleware/src/middleware.ts [app-route] (ecmascript)");
;
;
}),
"[project]/services/infrastructure-core/api-gateway/src/service.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "clearRoutePolicies",
    ()=>clearRoutePolicies,
    "evaluateGatewayRequest",
    ()=>evaluateGatewayRequest,
    "listRoutePolicies",
    ()=>listRoutePolicies,
    "registerRoutePolicy",
    ()=>registerRoutePolicy
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$gateway$2d$middleware$2f$src$2f$index$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/packages/gateway-middleware/src/index.ts [app-route] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$gateway$2d$middleware$2f$src$2f$middleware$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/gateway-middleware/src/middleware.ts [app-route] (ecmascript)");
;
const policies = new Map();
function policyKey(path, method) {
    return `${method.toUpperCase()}:${path}`;
}
function secretFromEnv() {
    const secret = process.env.GATEWAY_AUTH_SECRET?.trim();
    if (!secret) {
        throw new Error('GATEWAY_AUTH_SECRET is required for API gateway authorization');
    }
    return secret;
}
function registerRoutePolicy(policy) {
    for (const method of policy.methods){
        policies.set(policyKey(policy.path, method), {
            ...policy,
            methods: [
                ...policy.methods
            ]
        });
    }
}
function listRoutePolicies() {
    const unique = new Map();
    for (const policy of policies.values()){
        unique.set(policy.path, policy);
    }
    return Array.from(unique.values());
}
function clearRoutePolicies() {
    policies.clear();
}
function evaluateGatewayRequest(input) {
    if (!input.tenantId || !input.workspaceId) {
        return {
            status: 403,
            allowed: false,
            reason: 'Missing tenant_id or workspace_id in gateway request scope'
        };
    }
    const routePolicy = policies.get(policyKey(input.path, input.method));
    if (!routePolicy) {
        return {
            status: 404,
            allowed: false,
            reason: `No route policy configured for ${input.method} ${input.path}`
        };
    }
    const auth = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$gateway$2d$middleware$2f$src$2f$middleware$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["enforceGatewayRequest"])({
        path: input.path,
        method: input.method,
        headers: input.headers,
        tenantId: input.tenantId,
        workspaceId: input.workspaceId,
        requiredRoles: routePolicy.requiredRoles
    }, secretFromEnv());
    if (!auth.allowed) {
        return {
            status: auth.status,
            allowed: false,
            reason: auth.reason,
            routePolicy
        };
    }
    return {
        status: 200,
        allowed: true,
        reason: 'Gateway request authorized',
        forwardedHeaders: auth.forwardedHeaders,
        routePolicy
    };
}
registerRoutePolicy({
    path: '/v1/dashboard',
    methods: [
        'GET'
    ],
    requiredRoles: [
        'workspace_viewer'
    ]
});
registerRoutePolicy({
    path: '/v1/agents',
    methods: [
        'GET'
    ],
    requiredRoles: [
        'workspace_viewer'
    ]
});
registerRoutePolicy({
    path: '/v1/autonomy',
    methods: [
        'GET'
    ],
    requiredRoles: [
        'workspace_viewer'
    ]
});
registerRoutePolicy({
    path: '/v1/billing/usage',
    methods: [
        'GET'
    ],
    requiredRoles: [
        'billing_admin'
    ]
});
registerRoutePolicy({
    path: '/v1/billing/portal-session',
    methods: [
        'POST'
    ],
    requiredRoles: [
        'billing_admin'
    ]
});
registerRoutePolicy({
    path: '/v1/audit/events',
    methods: [
        'GET'
    ],
    requiredRoles: [
        'security_admin'
    ]
});
registerRoutePolicy({
    path: '/v1/integrations/available-toolkits',
    methods: [
        'GET'
    ],
    requiredRoles: [
        'workspace_viewer'
    ]
});
registerRoutePolicy({
    path: '/v1/integrations/initiate-connect',
    methods: [
        'POST'
    ],
    requiredRoles: [
        'workspace_operator'
    ]
});
registerRoutePolicy({
    path: '/v1/integrations/callback',
    methods: [
        'GET'
    ],
    requiredRoles: [
        'workspace_operator'
    ]
});
registerRoutePolicy({
    path: '/v1/integrations/my-connections',
    methods: [
        'GET'
    ],
    requiredRoles: [
        'workspace_viewer'
    ]
});
registerRoutePolicy({
    path: '/v1/integrations/disconnect',
    methods: [
        'DELETE'
    ],
    requiredRoles: [
        'workspace_operator'
    ]
});
registerRoutePolicy({
    path: '/v1/integrations/overview',
    methods: [
        'GET'
    ],
    requiredRoles: [
        'workspace_viewer'
    ]
});
registerRoutePolicy({
    path: '/v1/integrations/reconnect',
    methods: [
        'POST'
    ],
    requiredRoles: [
        'workspace_operator'
    ]
});
registerRoutePolicy({
    path: '/v1/integrations/custom-api-keys',
    methods: [
        'GET',
        'POST',
        'DELETE'
    ],
    requiredRoles: [
        'workspace_operator'
    ]
});
registerRoutePolicy({
    path: '/v1/integrations/mcp-export',
    methods: [
        'POST'
    ],
    requiredRoles: [
        'workspace_operator'
    ]
});
registerRoutePolicy({
    path: '/v1/integrations/fallback-slo',
    methods: [
        'GET'
    ],
    requiredRoles: [
        'workspace_viewer'
    ]
});
registerRoutePolicy({
    path: '/v1/onboarding/signup',
    methods: [
        'POST'
    ],
    requiredRoles: [
        'workspace_operator'
    ]
});
registerRoutePolicy({
    path: '/v1/onboarding/workspace',
    methods: [
        'POST'
    ],
    requiredRoles: [
        'workspace_operator'
    ]
});
registerRoutePolicy({
    path: '/v1/onboarding/connect-tools',
    methods: [
        'POST'
    ],
    requiredRoles: [
        'workspace_operator'
    ]
});
registerRoutePolicy({
    path: '/v1/onboarding/first-goal',
    methods: [
        'POST'
    ],
    requiredRoles: [
        'workspace_operator'
    ]
});
registerRoutePolicy({
    path: '/v1/onboarding/demo-cycle',
    methods: [
        'POST'
    ],
    requiredRoles: [
        'workspace_operator'
    ]
});
registerRoutePolicy({
    path: '/v1/onboarding/demo-cycle/stream',
    methods: [
        'POST'
    ],
    requiredRoles: [
        'workspace_operator'
    ]
});
registerRoutePolicy({
    path: '/v1/onboarding/demo-cycle/events',
    methods: [
        'GET'
    ],
    requiredRoles: [
        'workspace_viewer'
    ]
});
registerRoutePolicy({
    path: '/v1/settings/toolkit-criticality',
    methods: [
        'GET',
        'DELETE'
    ],
    requiredRoles: [
        'workspace_admin'
    ]
});
registerRoutePolicy({
    path: '/v1/settings/toolkit-criticality/upsert',
    methods: [
        'POST'
    ],
    requiredRoles: [
        'workspace_admin'
    ]
});
registerRoutePolicy({
    path: '/v1/prompt/weekly-auto-upgrade',
    methods: [
        'POST'
    ],
    requiredRoles: [
        'workspace_admin'
    ]
});
}),
"[project]/services/autonomy-control-layer/budget-governor/src/service.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "checkBudget",
    ()=>checkBudget,
    "commitSpend",
    ()=>commitSpend,
    "configureBudget",
    ()=>configureBudget,
    "forecastMonthlyBurn",
    ()=>forecastMonthlyBurn,
    "getBudgetState",
    ()=>getBudgetState,
    "listBudgetStates",
    ()=>listBudgetStates,
    "listSpends",
    ()=>listSpends,
    "setBudgetPersistenceAdapter",
    ()=>setBudgetPersistenceAdapter
]);
const policies = new Map();
const spends = [];
let budgetPersistenceAdapter;
const DEFAULT_SCOPE = {
    tenantId: 'public',
    workspaceId: 'default'
};
function strictRuntime() {
    return process.env.AI_OFFICE_ENFORCE_REAL_MODE === 'true';
}
function normalizeScope(scope) {
    if (strictRuntime() && (!scope?.tenantId || !scope?.workspaceId)) {
        throw new Error('Budget scope requires tenantId and workspaceId in production runtime');
    }
    return {
        tenantId: scope?.tenantId ?? DEFAULT_SCOPE.tenantId,
        workspaceId: scope?.workspaceId ?? DEFAULT_SCOPE.workspaceId,
        agentId: scope?.agentId ?? 'unassigned-agent'
    };
}
function policyKey(engineId, scope) {
    const normalized = normalizeScope(scope);
    return `${normalized.tenantId}:${normalized.workspaceId}:${engineId}`;
}
function nowIso() {
    return new Date().toISOString();
}
function persistBudgetState(state) {
    if (!budgetPersistenceAdapter || !state) {
        if (strictRuntime() && state) {
            throw new Error('Budget persistence adapter is required in production runtime');
        }
        return;
    }
    void budgetPersistenceAdapter.upsertBudgetState(state);
}
function persistSpend(record) {
    if (!budgetPersistenceAdapter) {
        if (strictRuntime()) {
            throw new Error('Budget persistence adapter is required in production runtime');
        }
        return;
    }
    void budgetPersistenceAdapter.appendSpend(record);
}
function setBudgetPersistenceAdapter(adapter) {
    budgetPersistenceAdapter = adapter;
}
function currentSpent(engineId, scope) {
    const normalized = normalizeScope(scope);
    return spends.filter((record)=>record.engineId === engineId && record.tenantId === normalized.tenantId && record.workspaceId === normalized.workspaceId).reduce((sum, record)=>sum + record.amount, 0);
}
function configureBudget(policy) {
    const scope = normalizeScope({
        tenantId: policy.tenantId,
        workspaceId: policy.workspaceId,
        agentId: policy.agentId ?? policy.engineId
    });
    const normalized = {
        engineId: policy.engineId,
        tenantId: scope.tenantId,
        workspaceId: scope.workspaceId,
        agentId: scope.agentId,
        monthlyCeiling: policy.monthlyCeiling,
        currency: policy.currency,
        warningThresholdPct: policy.warningThresholdPct ?? 0.8
    };
    policies.set(policyKey(normalized.engineId, normalized), normalized);
    const state = getBudgetState(normalized.engineId, normalized);
    persistBudgetState(state);
    return state;
}
function getBudgetState(engineId, scope) {
    const policy = policies.get(policyKey(engineId, scope));
    if (!policy) {
        return undefined;
    }
    const spent = currentSpent(engineId, policy);
    return {
        ...policy,
        spent,
        remaining: Math.max(0, policy.monthlyCeiling - spent)
    };
}
function checkBudget(engineId, proposedAmount, scope) {
    const state = getBudgetState(engineId, scope);
    if (!state) {
        return {
            allowed: false,
            remainingAfter: 0,
            reason: `No budget policy configured for ${engineId}`
        };
    }
    const remainingAfter = state.remaining - proposedAmount;
    if (remainingAfter < 0) {
        return {
            allowed: false,
            remainingAfter,
            reason: 'Budget ceiling exceeded'
        };
    }
    return {
        allowed: true,
        remainingAfter,
        reason: 'Budget check passed'
    };
}
function commitSpend(input) {
    const scope = normalizeScope({
        tenantId: input.tenantId,
        workspaceId: input.workspaceId,
        agentId: input.agentId ?? input.engineId
    });
    const decision = checkBudget(input.engineId, input.amount, scope);
    if (!decision.allowed) {
        return undefined;
    }
    const spendRecord = {
        engineId: input.engineId,
        tenantId: scope.tenantId,
        workspaceId: scope.workspaceId,
        agentId: scope.agentId,
        amount: input.amount,
        objectiveId: input.objectiveId,
        note: input.note,
        timestamp: nowIso()
    };
    spends.push(spendRecord);
    persistSpend(spendRecord);
    const state = getBudgetState(input.engineId, scope);
    persistBudgetState(state);
    return state;
}
function listBudgetStates(scope) {
    const states = Array.from(policies.keys()).map((key)=>{
        const [tenantId, workspaceId, ...engineParts] = key.split(':');
        const engineId = engineParts.join(':');
        return getBudgetState(engineId, {
            tenantId,
            workspaceId
        });
    }).filter((state)=>state !== undefined);
    if (!scope) {
        return states;
    }
    const normalized = normalizeScope(scope);
    return states.filter((state)=>{
        if (state.tenantId !== normalized.tenantId) {
            return false;
        }
        if (state.workspaceId !== normalized.workspaceId) {
            return false;
        }
        if (scope.agentId && state.agentId !== scope.agentId) {
            return false;
        }
        return true;
    });
}
function listSpends(engineId, scope) {
    const normalized = scope ? normalizeScope(scope) : undefined;
    return spends.filter((record)=>{
        if (engineId && record.engineId !== engineId) {
            return false;
        }
        if (!normalized) {
            return true;
        }
        if (record.tenantId !== normalized.tenantId) {
            return false;
        }
        if (record.workspaceId !== normalized.workspaceId) {
            return false;
        }
        if (scope?.agentId && record.agentId !== scope.agentId) {
            return false;
        }
        return true;
    });
}
function forecastMonthlyBurn(engineId, scope) {
    const engineSpends = listSpends(engineId, scope);
    if (engineSpends.length === 0) {
        return 0;
    }
    const total = engineSpends.reduce((sum, record)=>sum + record.amount, 0);
    const daysObserved = Math.max(1, Math.ceil(engineSpends.length / 2));
    const dailyAverage = total / daysObserved;
    return dailyAverage * 30;
}
}),
"[project]/services/operations-finance-engine/saas-billing-core/src/stripe-client.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "createStripePortalSession",
    ()=>createStripePortalSession,
    "sendStripeMeterEvent",
    ()=>sendStripeMeterEvent,
    "setStripeBillingAdapter",
    ()=>setStripeBillingAdapter
]);
let stripeBillingAdapter;
function stripeApiBaseUrl() {
    return process.env.STRIPE_API_BASE_URL ?? 'https://api.stripe.com';
}
function stripeSecretKey() {
    const key = process.env.STRIPE_SECRET_KEY?.trim();
    if (!key) {
        throw new Error('STRIPE_SECRET_KEY is required for Stripe billing integration');
    }
    return key;
}
async function stripeFormRequest(input) {
    const response = await fetch(`${stripeApiBaseUrl()}${input.path}`, {
        method: 'POST',
        headers: {
            authorization: `Bearer ${stripeSecretKey()}`,
            'content-type': 'application/x-www-form-urlencoded'
        },
        body: input.body.toString()
    });
    const json = await response.json().catch(()=>({
            error: {
                message: 'Unable to parse Stripe response body'
            }
        }));
    return {
        ok: response.ok,
        status: response.status,
        json
    };
}
const defaultAdapter = {
    async sendMeterEvent (input) {
        const body = new URLSearchParams();
        body.set('event_name', input.eventName);
        body.set('identifier', input.identifier);
        body.set('payload[stripe_customer_id]', input.customerId);
        body.set('payload[value]', String(Math.max(0, input.value)));
        body.set('payload[timestamp]', String(Math.max(0, Math.floor(input.timestamp))));
        try {
            const response = await stripeFormRequest({
                path: '/v1/billing/meter_events',
                body
            });
            if (!response.ok) {
                const errorObj = response.json.error;
                return {
                    accepted: false,
                    provider: 'stripe',
                    reason: errorObj?.message ?? `Stripe meter event API request failed (status=${response.status})`
                };
            }
            const eventId = typeof response.json.id === 'string' && response.json.id.length > 0 ? response.json.id : undefined;
            return {
                accepted: true,
                provider: 'stripe',
                eventId,
                reason: 'Stripe meter event accepted'
            };
        } catch (error) {
            return {
                accepted: false,
                provider: 'stripe',
                reason: error instanceof Error ? error.message : 'Stripe meter event request failed'
            };
        }
    },
    async createPortalSession (input) {
        const body = new URLSearchParams();
        body.set('customer', input.customerId);
        body.set('return_url', input.returnUrl);
        try {
            const response = await stripeFormRequest({
                path: '/v1/billing_portal/sessions',
                body
            });
            if (!response.ok) {
                const errorObj = response.json.error;
                return {
                    accepted: false,
                    provider: 'stripe',
                    reason: errorObj?.message ?? `Stripe portal session request failed (status=${response.status})`
                };
            }
            return {
                accepted: true,
                provider: 'stripe',
                sessionId: typeof response.json.id === 'string' ? response.json.id : undefined,
                url: typeof response.json.url === 'string' ? response.json.url : undefined,
                reason: 'Stripe portal session created'
            };
        } catch (error) {
            return {
                accepted: false,
                provider: 'stripe',
                reason: error instanceof Error ? error.message : 'Stripe portal session request failed'
            };
        }
    }
};
function resolveAdapter() {
    return stripeBillingAdapter ?? defaultAdapter;
}
function setStripeBillingAdapter(adapter) {
    stripeBillingAdapter = adapter;
}
async function sendStripeMeterEvent(input) {
    return resolveAdapter().sendMeterEvent(input);
}
async function createStripePortalSession(input) {
    return resolveAdapter().createPortalSession(input);
}
}),
"[project]/services/operations-finance-engine/saas-billing-core/src/service.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "applySubscriptionStatusByStripeCustomer",
    ()=>applySubscriptionStatusByStripeCustomer,
    "createBillingPortalSession",
    ()=>createBillingPortalSession,
    "detectUsageAnomalies",
    ()=>detectUsageAnomalies,
    "enforceQuotaWithBudgetGovernor",
    ()=>enforceQuotaWithBudgetGovernor,
    "estimateBillPreview",
    ()=>estimateBillPreview,
    "findScopeByStripeCustomer",
    ()=>findScopeByStripeCustomer,
    "getPlanLibrary",
    ()=>getPlanLibrary,
    "getSubscription",
    ()=>getSubscription,
    "getThrottleState",
    ()=>getThrottleState,
    "getUsageSummary",
    ()=>getUsageSummary,
    "linkStripeCustomer",
    ()=>linkStripeCustomer,
    "listBillingWindows",
    ()=>listBillingWindows,
    "listSubscriptions",
    ()=>listSubscriptions,
    "listUsageEvents",
    ()=>listUsageEvents,
    "listWebhookEvents",
    ()=>listWebhookEvents,
    "meterEventNameForMetric",
    ()=>meterEventNameForMetric,
    "normalizeBillingPlan",
    ()=>normalizeBillingPlan,
    "reconcileStripeMeterEvents",
    ()=>reconcileStripeMeterEvents,
    "recordUsage",
    ()=>recordUsage,
    "recordWebhookEvent",
    ()=>recordWebhookEvent,
    "resetUsageWindow",
    ()=>resetUsageWindow,
    "setBillingPersistenceAdapter",
    ()=>setBillingPersistenceAdapter,
    "setConnectionsActive",
    ()=>setConnectionsActive,
    "upsertSubscription",
    ()=>upsertSubscription,
    "usageDashboard",
    ()=>usageDashboard
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$budget$2d$governor$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/services/autonomy-control-layer/budget-governor/src/service.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$operations$2d$finance$2d$engine$2f$saas$2d$billing$2d$core$2f$src$2f$stripe$2d$client$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/services/operations-finance-engine/saas-billing-core/src/stripe-client.ts [app-route] (ecmascript)");
;
;
const USAGE_METRICS = [
    'actions_executed',
    'connections_active',
    'goals_completed',
    'fallback_count',
    'llm_tokens',
    'api_calls',
    'ads_spend',
    'external_api_calls',
    'storage_gb_hours'
];
const METER_EVENT_BY_METRIC = {
    actions_executed: 'ai_actions_executed',
    connections_active: 'ai_connections_active',
    goals_completed: 'ai_goals_completed',
    fallback_count: 'ai_fallback_count',
    llm_tokens: 'ai_llm_tokens',
    api_calls: 'ai_api_calls',
    ads_spend: 'ai_ads_spend',
    external_api_calls: 'ai_external_api_calls',
    storage_gb_hours: 'ai_storage_gb_hours'
};
const PLAN_ALIAS = {
    starter: 'free',
    growth: 'pro'
};
function withMetrics(input) {
    const output = {};
    for (const metric of USAGE_METRICS){
        output[metric] = input[metric] ?? 0;
    }
    return output;
}
const PLAN_LIBRARY = {
    free: {
        plan: 'free',
        baseFee: 0,
        currency: 'USD',
        hardThrottle: true,
        limits: withMetrics({
            actions_executed: 0,
            connections_active: 3,
            goals_completed: 5,
            fallback_count: 5_000,
            llm_tokens: 200_000,
            api_calls: 5_000,
            ads_spend: 0,
            external_api_calls: 2_500,
            storage_gb_hours: 200
        }),
        overageRates: withMetrics({
            actions_executed: 0,
            connections_active: 0,
            goals_completed: 0,
            fallback_count: 0,
            llm_tokens: 0,
            api_calls: 0,
            ads_spend: 0,
            external_api_calls: 0,
            storage_gb_hours: 0
        }),
        features: [
            'limited autonomy',
            'up to 5 completed goals per month',
            'basic support'
        ]
    },
    pro: {
        plan: 'pro',
        baseFee: 49,
        currency: 'USD',
        hardThrottle: true,
        limits: withMetrics({
            actions_executed: 50_000_000,
            connections_active: 10,
            goals_completed: 50_000,
            fallback_count: 500_000,
            llm_tokens: 30_000_000,
            api_calls: 1_500_000,
            ads_spend: 250_000,
            external_api_calls: 700_000,
            storage_gb_hours: 200_000
        }),
        overageRates: withMetrics({
            actions_executed: 0,
            connections_active: 9,
            goals_completed: 0,
            fallback_count: 0,
            llm_tokens: 0.0000011,
            api_calls: 0.00035,
            ads_spend: 0,
            external_api_calls: 0.0008,
            storage_gb_hours: 0.01
        }),
        features: [
            'real autonomy execution',
            'up to 10 active connections',
            'priority queue execution'
        ]
    },
    enterprise: {
        plan: 'enterprise',
        baseFee: 499,
        currency: 'USD',
        hardThrottle: false,
        limits: withMetrics({
            actions_executed: 1_000_000_000,
            connections_active: 1_000_000,
            goals_completed: 1_000_000,
            fallback_count: 1_000_000,
            llm_tokens: 1_000_000_000,
            api_calls: 1_000_000_000,
            ads_spend: 1_000_000_000,
            external_api_calls: 1_000_000_000,
            storage_gb_hours: 1_000_000_000
        }),
        overageRates: withMetrics({
            actions_executed: 0,
            connections_active: 0,
            goals_completed: 0,
            fallback_count: 0,
            llm_tokens: 0,
            api_calls: 0,
            ads_spend: 0,
            external_api_calls: 0,
            storage_gb_hours: 0
        }),
        features: [
            'custom policy controls',
            'priority support',
            'custom invoicing and procurement'
        ]
    }
};
const subscriptions = new Map();
const usageEvents = [];
const webhookEvents = [];
const activeConnectionsGauge = new Map();
let billingPersistenceAdapter;
function nowIso() {
    return new Date().toISOString();
}
function scopeKey(scope) {
    return `${scope.tenantId}:${scope.workspaceId}`;
}
function billingWindowForDate(date) {
    const year = date.getUTCFullYear();
    const month = String(date.getUTCMonth() + 1).padStart(2, '0');
    return `${year}-${month}`;
}
function currentBillingWindow(reference = new Date()) {
    return billingWindowForDate(reference);
}
function previousBillingWindow(window) {
    const [yearRaw, monthRaw] = window.split('-');
    const year = Number(yearRaw);
    const month = Number(monthRaw);
    if (!Number.isFinite(year) || !Number.isFinite(month) || month < 1 || month > 12) {
        return currentBillingWindow(new Date(Date.now() - 31 * 24 * 60 * 60 * 1000));
    }
    if (month === 1) {
        return `${year - 1}-12`;
    }
    return `${year}-${String(month - 1).padStart(2, '0')}`;
}
function emptyTotals() {
    return withMetrics({});
}
function round(value) {
    return Number(value.toFixed(4));
}
function roundMoney(value) {
    return Number(value.toFixed(2));
}
function enforcementMode() {
    return process.env.BILLING_ENFORCEMENT_MODE === 'required' ? 'required' : 'optional';
}
function persistSubscription(subscription) {
    if (!billingPersistenceAdapter) {
        return;
    }
    void billingPersistenceAdapter.upsertSubscription(subscription);
}
function persistUsageEvent(event) {
    if (!billingPersistenceAdapter) {
        return;
    }
    void billingPersistenceAdapter.appendUsageEvent(event);
}
function persistWebhookEvent(event) {
    if (!billingPersistenceAdapter) {
        return;
    }
    void billingPersistenceAdapter.appendWebhookEvent(event);
}
function copyPlanProfile(profile) {
    return {
        ...profile,
        limits: {
            ...profile.limits
        },
        overageRates: {
            ...profile.overageRates
        },
        features: [
            ...profile.features
        ]
    };
}
function copySubscription(subscription) {
    return {
        ...subscription,
        limits: {
            ...subscription.limits
        },
        overageRates: {
            ...subscription.overageRates
        },
        features: [
            ...subscription.features
        ]
    };
}
function normalizeUsageMetric(metric) {
    if (USAGE_METRICS.includes(metric)) {
        return metric;
    }
    return undefined;
}
function autoProvisionPlan() {
    const configured = normalizeBillingPlan(process.env.BILLING_AUTO_PROVISION_PLAN);
    return configured ?? 'pro';
}
function resolveStripeMeterEventName(metric) {
    return METER_EVENT_BY_METRIC[metric];
}
async function syncUsageEventToStripe(event, subscription) {
    event.stripeSyncAttempts += 1;
    if (event.quantity <= 0) {
        event.stripeSyncStatus = 'skipped';
        event.stripeSyncError = 'Non-positive quantities are not sent to Stripe meter events';
        return undefined;
    }
    if (!subscription.stripeCustomerId) {
        event.stripeSyncStatus = 'skipped';
        event.stripeSyncError = 'Subscription does not have Stripe customer linkage';
        return undefined;
    }
    const result = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$operations$2d$finance$2d$engine$2f$saas$2d$billing$2d$core$2f$src$2f$stripe$2d$client$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["sendStripeMeterEvent"])({
        customerId: subscription.stripeCustomerId,
        eventName: event.stripeMeterEventName,
        value: event.quantity,
        timestamp: Math.floor(new Date(event.timestamp).valueOf() / 1000),
        identifier: event.id
    });
    if (result.accepted) {
        event.stripeSyncStatus = 'sent';
        event.stripeEventId = result.eventId;
        event.stripeSyncError = undefined;
    } else {
        event.stripeSyncStatus = 'failed';
        event.stripeSyncError = result.reason;
    }
    return result;
}
function dispatchStripeSync(input) {
    if (!input.meterToStripe) {
        input.event.stripeSyncStatus = 'skipped';
        input.event.stripeSyncError = 'Stripe sync disabled for this usage event';
        return;
    }
    void syncUsageEventToStripe(input.event, input.subscription);
}
function resolveSubscriptionForScope(scope) {
    const existing = subscriptions.get(scopeKey(scope));
    if (existing) {
        return existing;
    }
    if (enforcementMode() === 'required') {
        return undefined;
    }
    return upsertSubscription({
        tenantId: scope.tenantId,
        workspaceId: scope.workspaceId,
        plan: autoProvisionPlan(),
        status: 'trialing'
    });
}
function buildQuotaSnapshot(subscription, summary) {
    return USAGE_METRICS.map((metric)=>{
        const used = round(summary.totals[metric]);
        const limit = subscription?.limits[metric] ?? 0;
        const remaining = Math.max(0, round(limit - used));
        const utilizationPct = limit <= 0 ? used > 0 ? 100 : 0 : round(used / limit * 100);
        return {
            metric,
            used,
            limit,
            remaining,
            utilizationPct,
            isOverLimit: used > limit
        };
    });
}
function subscriptionsForScope(scope) {
    const all = Array.from(subscriptions.values());
    if (!scope) {
        return all;
    }
    return all.filter((item)=>item.tenantId === scope.tenantId && item.workspaceId === scope.workspaceId);
}
function activeConnectionsForScope(scope) {
    return Math.max(0, activeConnectionsGauge.get(scopeKey(scope)) ?? 0);
}
function minimumAnomalyThreshold(metric) {
    if (metric === 'actions_executed') {
        return 100;
    }
    if (metric === 'goals_completed') {
        return 3;
    }
    if (metric === 'fallback_count') {
        return 10;
    }
    if (metric === 'connections_active') {
        return 2;
    }
    return 50;
}
function setBillingPersistenceAdapter(adapter) {
    billingPersistenceAdapter = adapter;
}
function normalizeBillingPlan(plan) {
    if (!plan) {
        return undefined;
    }
    if (plan === 'free' || plan === 'pro' || plan === 'enterprise') {
        return plan;
    }
    if (plan === 'starter' || plan === 'growth') {
        return PLAN_ALIAS[plan];
    }
    return undefined;
}
function getPlanLibrary() {
    return {
        free: copyPlanProfile(PLAN_LIBRARY.free),
        pro: copyPlanProfile(PLAN_LIBRARY.pro),
        enterprise: copyPlanProfile(PLAN_LIBRARY.enterprise)
    };
}
function upsertSubscription(input) {
    const normalizedPlan = normalizeBillingPlan(input.plan);
    if (!normalizedPlan) {
        throw new Error(`Unsupported billing plan: ${input.plan}`);
    }
    const key = scopeKey({
        tenantId: input.tenantId,
        workspaceId: input.workspaceId
    });
    const baseline = PLAN_LIBRARY[normalizedPlan];
    const existing = subscriptions.get(key);
    const timestamp = nowIso();
    const subscription = {
        tenantId: input.tenantId,
        workspaceId: input.workspaceId,
        plan: normalizedPlan,
        status: input.status ?? existing?.status ?? 'active',
        stripeCustomerId: input.stripeCustomerId ?? existing?.stripeCustomerId,
        currency: input.currency ?? baseline.currency,
        baseFee: baseline.baseFee,
        hardThrottle: input.hardThrottle ?? baseline.hardThrottle,
        limits: {
            ...baseline.limits,
            ...existing?.limits,
            ...input.limits
        },
        overageRates: {
            ...baseline.overageRates,
            ...existing?.overageRates,
            ...input.overageRates
        },
        features: input.features ?? existing?.features ?? [
            ...baseline.features
        ],
        createdAt: existing?.createdAt ?? timestamp,
        updatedAt: timestamp
    };
    subscriptions.set(key, subscription);
    persistSubscription(subscription);
    if (!activeConnectionsGauge.has(key)) {
        activeConnectionsGauge.set(key, 0);
    }
    return copySubscription(subscription);
}
function getSubscription(scope) {
    const subscription = subscriptions.get(scopeKey(scope));
    return subscription ? copySubscription(subscription) : undefined;
}
function listSubscriptions(tenantId) {
    const values = Array.from(subscriptions.values()).map(copySubscription);
    if (!tenantId) {
        return values;
    }
    return values.filter((subscription)=>subscription.tenantId === tenantId);
}
function linkStripeCustomer(scope, stripeCustomerId) {
    const key = scopeKey(scope);
    const subscription = subscriptions.get(key);
    if (!subscription) {
        return undefined;
    }
    const updated = {
        ...subscription,
        stripeCustomerId,
        updatedAt: nowIso()
    };
    subscriptions.set(key, updated);
    persistSubscription(updated);
    return copySubscription(updated);
}
function listUsageEvents(scope, metric, options) {
    return usageEvents.filter((event)=>{
        if (event.tenantId !== scope.tenantId || event.workspaceId !== scope.workspaceId) {
            return false;
        }
        if (metric && event.metric !== metric) {
            return false;
        }
        if (options?.billingWindow && event.billingWindow !== options.billingWindow) {
            return false;
        }
        return true;
    }).map((event)=>({
            ...event
        }));
}
function getUsageSummary(scope, options) {
    const billingWindow = options?.billingWindow ?? currentBillingWindow();
    const events = listUsageEvents(scope, undefined, {
        billingWindow
    });
    const totals = emptyTotals();
    for (const event of events){
        if (event.aggregation === 'counter') {
            totals[event.metric] += event.quantity;
        }
    }
    const latestGauge = events.filter((event)=>event.metric === 'connections_active' && event.aggregation === 'gauge').sort((left, right)=>right.timestamp.localeCompare(left.timestamp))[0];
    if (latestGauge) {
        totals.connections_active = Math.max(0, latestGauge.quantity);
    } else if (!options?.billingWindow || options.billingWindow === currentBillingWindow()) {
        totals.connections_active = activeConnectionsForScope(scope);
    }
    for (const metric of USAGE_METRICS){
        totals[metric] = Math.max(0, round(totals[metric]));
    }
    return {
        tenantId: scope.tenantId,
        workspaceId: scope.workspaceId,
        billingWindow,
        totals,
        eventCount: events.length
    };
}
function recordUsage(input) {
    if (!Number.isFinite(input.quantity) || input.quantity <= 0) {
        return {
            accepted: false,
            throttled: false,
            reason: 'Usage quantity must be greater than zero',
            currentTotal: 0,
            limit: 0,
            billingWindow: currentBillingWindow()
        };
    }
    const scope = {
        tenantId: input.tenantId,
        workspaceId: input.workspaceId
    };
    const subscription = resolveSubscriptionForScope(scope);
    const billingWindow = currentBillingWindow();
    if (!subscription) {
        return {
            accepted: false,
            throttled: true,
            reason: 'Subscription not configured for tenant workspace',
            currentTotal: 0,
            limit: 0,
            billingWindow
        };
    }
    if (subscription.status !== 'active' && subscription.status !== 'trialing') {
        return {
            accepted: false,
            throttled: true,
            reason: `Subscription status ${subscription.status} does not allow usage`,
            currentTotal: 0,
            limit: subscription.limits[input.metric],
            billingWindow,
            subscriptionPlan: subscription.plan
        };
    }
    const executionMode = input.executionMode ?? 'real';
    const summary = getUsageSummary(scope, {
        billingWindow
    });
    const currentTotal = summary.totals[input.metric];
    const projectedTotal = currentTotal + input.quantity;
    const limit = subscription.limits[input.metric];
    if (subscription.plan === 'free' && input.metric === 'actions_executed' && executionMode === 'real') {
        return {
            accepted: false,
            throttled: true,
            reason: 'Free plan does not allow real external action execution',
            currentTotal,
            limit,
            billingWindow,
            subscriptionPlan: subscription.plan
        };
    }
    if (subscription.hardThrottle && projectedTotal > limit) {
        return {
            accepted: false,
            throttled: true,
            reason: `Hard throttle: ${input.metric} exceeds plan limit`,
            currentTotal,
            limit,
            billingWindow,
            subscriptionPlan: subscription.plan
        };
    }
    const usageEvent = {
        id: `usage-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
        tenantId: input.tenantId,
        workspaceId: input.workspaceId,
        metric: input.metric,
        quantity: input.quantity,
        source: input.source,
        note: input.note,
        executionMode,
        billingWindow,
        aggregation: 'counter',
        stripeMeterEventName: resolveStripeMeterEventName(input.metric),
        stripeSyncStatus: 'pending',
        stripeSyncAttempts: 0,
        timestamp: nowIso()
    };
    usageEvents.push(usageEvent);
    persistUsageEvent(usageEvent);
    dispatchStripeSync({
        event: usageEvent,
        subscription,
        meterToStripe: input.meterToStripe ?? true
    });
    return {
        accepted: true,
        throttled: false,
        reason: 'Usage recorded',
        currentTotal: round(projectedTotal),
        limit,
        billingWindow,
        subscriptionPlan: subscription.plan
    };
}
function setConnectionsActive(input) {
    if (!Number.isFinite(input.activeConnections) || input.activeConnections < 0) {
        return {
            accepted: false,
            throttled: false,
            reason: 'activeConnections must be a non-negative number',
            currentTotal: 0,
            limit: 0,
            billingWindow: currentBillingWindow()
        };
    }
    const scope = {
        tenantId: input.tenantId,
        workspaceId: input.workspaceId
    };
    const subscription = resolveSubscriptionForScope(scope);
    const billingWindow = currentBillingWindow();
    if (!subscription) {
        return {
            accepted: false,
            throttled: true,
            reason: 'Subscription not configured for tenant workspace',
            currentTotal: 0,
            limit: 0,
            billingWindow
        };
    }
    const limit = subscription.limits.connections_active;
    if (subscription.hardThrottle && input.activeConnections > limit) {
        return {
            accepted: false,
            throttled: true,
            reason: 'Hard throttle: connections_active exceeds plan limit',
            currentTotal: activeConnectionsForScope(scope),
            limit,
            billingWindow,
            subscriptionPlan: subscription.plan
        };
    }
    activeConnectionsGauge.set(scopeKey(scope), Math.floor(input.activeConnections));
    const event = {
        id: `usage-gauge-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
        tenantId: input.tenantId,
        workspaceId: input.workspaceId,
        metric: 'connections_active',
        quantity: Math.floor(input.activeConnections),
        source: input.source,
        note: input.note,
        executionMode: 'real',
        billingWindow,
        aggregation: 'gauge',
        stripeMeterEventName: resolveStripeMeterEventName('connections_active'),
        stripeSyncStatus: 'pending',
        stripeSyncAttempts: 0,
        timestamp: nowIso()
    };
    usageEvents.push(event);
    persistUsageEvent(event);
    dispatchStripeSync({
        event,
        subscription,
        meterToStripe: input.meterToStripe ?? true
    });
    return {
        accepted: true,
        throttled: false,
        reason: 'connections_active synchronized',
        currentTotal: Math.floor(input.activeConnections),
        limit,
        billingWindow,
        subscriptionPlan: subscription.plan
    };
}
function estimateBillPreview(scope, options) {
    const subscription = subscriptions.get(scopeKey(scope));
    if (!subscription) {
        return undefined;
    }
    const summary = getUsageSummary(scope, {
        billingWindow: options?.billingWindow
    });
    const overageBreakdown = emptyTotals();
    for (const metric of USAGE_METRICS){
        const total = summary.totals[metric];
        const limit = subscription.limits[metric];
        const overageUnits = Math.max(0, total - limit);
        overageBreakdown[metric] = roundMoney(overageUnits * subscription.overageRates[metric]);
    }
    const overage = roundMoney(USAGE_METRICS.reduce((sum, metric)=>sum + overageBreakdown[metric], 0));
    return {
        tenantId: scope.tenantId,
        workspaceId: scope.workspaceId,
        billingWindow: summary.billingWindow,
        currency: subscription.currency,
        baseFee: subscription.baseFee,
        overage,
        overageBreakdown,
        total: roundMoney(subscription.baseFee + overage)
    };
}
function getThrottleState(scope, options) {
    const subscription = subscriptions.get(scopeKey(scope));
    if (!subscription) {
        return {
            throttled: enforcementMode() === 'required',
            reasons: enforcementMode() === 'required' ? [
                'No subscription configured'
            ] : []
        };
    }
    if (!subscription.hardThrottle) {
        return {
            throttled: false,
            reasons: []
        };
    }
    const summary = getUsageSummary(scope, options);
    const reasons = [];
    for (const metric of USAGE_METRICS){
        if (summary.totals[metric] > subscription.limits[metric]) {
            reasons.push(`${metric} exceeded plan limit`);
        }
    }
    return {
        throttled: reasons.length > 0,
        reasons
    };
}
function usageDashboard(scope, options) {
    const subscription = getSubscription(scope);
    const summary = getUsageSummary(scope, options);
    const preview = estimateBillPreview(scope, options);
    return {
        tenantId: scope.tenantId,
        workspaceId: scope.workspaceId,
        billingWindow: summary.billingWindow,
        subscription,
        summary,
        throttle: getThrottleState(scope, options),
        preview,
        quotas: buildQuotaSnapshot(subscription, summary)
    };
}
async function createBillingPortalSession(input) {
    const subscription = subscriptions.get(scopeKey({
        tenantId: input.tenantId,
        workspaceId: input.workspaceId
    }));
    if (!subscription) {
        return {
            created: false,
            provider: 'stripe',
            reason: 'Subscription not configured'
        };
    }
    if (!subscription.stripeCustomerId) {
        return {
            created: false,
            provider: 'stripe',
            reason: 'Stripe customer is not linked for this subscription'
        };
    }
    const portal = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$operations$2d$finance$2d$engine$2f$saas$2d$billing$2d$core$2f$src$2f$stripe$2d$client$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["createStripePortalSession"])({
        customerId: subscription.stripeCustomerId,
        returnUrl: input.returnUrl
    });
    return {
        created: portal.accepted,
        provider: portal.provider,
        reason: portal.reason,
        sessionId: portal.sessionId,
        url: portal.url
    };
}
async function reconcileStripeMeterEvents(input) {
    const report = {
        scanned: 0,
        retried: 0,
        sent: 0,
        failed: 0,
        skipped: 0
    };
    const maxEvents = Math.max(1, input?.maxEvents ?? 500);
    const maxAttempts = Math.max(1, input?.maxAttempts ?? 5);
    const pending = usageEvents.filter((event)=>{
        if (input?.tenantId && event.tenantId !== input.tenantId) {
            return false;
        }
        if (input?.workspaceId && event.workspaceId !== input.workspaceId) {
            return false;
        }
        if (event.stripeSyncAttempts >= maxAttempts) {
            return false;
        }
        return event.stripeSyncStatus === 'pending' || event.stripeSyncStatus === 'failed';
    });
    report.scanned = pending.length;
    for (const event of pending.slice(0, maxEvents)){
        const subscription = subscriptions.get(scopeKey({
            tenantId: event.tenantId,
            workspaceId: event.workspaceId
        }));
        if (!subscription) {
            event.stripeSyncStatus = 'skipped';
            event.stripeSyncError = 'Subscription missing during reconciliation';
            report.skipped += 1;
            continue;
        }
        report.retried += 1;
        const result = await syncUsageEventToStripe(event, subscription);
        if (!result) {
            report.skipped += 1;
            continue;
        }
        if (result.accepted) {
            report.sent += 1;
            continue;
        }
        report.failed += 1;
    }
    return report;
}
function detectUsageAnomalies(input) {
    const multiplier = Math.max(2, input?.multiplier ?? 3);
    const billingWindow = input?.billingWindow ?? currentBillingWindow();
    const baselineWindow = previousBillingWindow(billingWindow);
    const scoped = subscriptionsForScope(input?.tenantId && input?.workspaceId ? {
        tenantId: input.tenantId,
        workspaceId: input.workspaceId
    } : undefined);
    const anomalies = [];
    for (const subscription of scoped){
        const scope = {
            tenantId: subscription.tenantId,
            workspaceId: subscription.workspaceId
        };
        const current = getUsageSummary(scope, {
            billingWindow
        });
        const baseline = getUsageSummary(scope, {
            billingWindow: baselineWindow
        });
        for (const metric of USAGE_METRICS){
            const currentTotal = current.totals[metric];
            const baselineTotal = baseline.totals[metric];
            const threshold = Math.max(minimumAnomalyThreshold(metric), baselineTotal * multiplier);
            if (currentTotal <= threshold) {
                continue;
            }
            const ratio = baselineTotal <= 0 ? currentTotal : currentTotal / baselineTotal;
            anomalies.push({
                tenantId: scope.tenantId,
                workspaceId: scope.workspaceId,
                metric,
                billingWindow,
                baselineWindow,
                currentTotal,
                baselineTotal,
                spikeRatio: round(ratio),
                severity: ratio >= multiplier * 1.5 ? 'high' : 'medium',
                reason: `${metric} usage spiked above threshold`
            });
        }
    }
    return anomalies;
}
function enforceQuotaWithBudgetGovernor(input) {
    if ("TURBOPACK compile-time falsy", 0) //TURBOPACK unreachable
    ;
    const scope = {
        tenantId: input.tenantId,
        workspaceId: input.workspaceId,
        agentId: input.agentId
    };
    const estimatedCost = Math.max(0, input.estimatedCost ?? 0);
    const budgetState = (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$budget$2d$governor$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getBudgetState"])(input.engineId, scope);
    if (estimatedCost > 0 && budgetState) {
        const budgetDecision = (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$budget$2d$governor$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["checkBudget"])(input.engineId, estimatedCost, scope);
        if (!budgetDecision.allowed) {
            return {
                allowed: false,
                reason: `Budget governor blocked billing meter operation: ${budgetDecision.reason}`,
                budgetDecision: {
                    allowed: false,
                    reason: budgetDecision.reason,
                    remainingAfter: budgetDecision.remainingAfter
                }
            };
        }
    }
    const usageDecision = input.metric === 'connections_active' ? setConnectionsActive({
        tenantId: input.tenantId,
        workspaceId: input.workspaceId,
        activeConnections: Math.floor(input.quantity),
        source: input.source,
        note: input.note,
        meterToStripe: input.meterToStripe
    }) : recordUsage({
        tenantId: input.tenantId,
        workspaceId: input.workspaceId,
        metric: input.metric,
        quantity: input.quantity,
        source: input.source,
        note: input.note,
        executionMode: input.executionMode,
        meterToStripe: input.meterToStripe
    });
    if (!usageDecision.accepted) {
        return {
            allowed: false,
            reason: usageDecision.reason,
            usageDecision,
            subscriptionPlan: usageDecision.subscriptionPlan
        };
    }
    if (estimatedCost > 0 && input.commitBudgetOnAccept && budgetState) {
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$budget$2d$governor$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["commitSpend"])({
            engineId: input.engineId,
            tenantId: input.tenantId,
            workspaceId: input.workspaceId,
            agentId: input.agentId,
            amount: estimatedCost,
            objectiveId: input.objectiveId,
            note: input.note ?? `Billing-enforced meter: ${input.metric}`
        });
    }
    return {
        allowed: true,
        reason: 'Quota and budget checks passed',
        usageDecision,
        budgetDecision: estimatedCost > 0 && budgetState ? {
            allowed: true,
            reason: 'Budget check passed',
            remainingAfter: (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$budget$2d$governor$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["checkBudget"])(input.engineId, estimatedCost, scope).remainingAfter
        } : undefined,
        subscriptionPlan: usageDecision.subscriptionPlan
    };
}
function resetUsageWindow(scope) {
    let removed = 0;
    for(let index = usageEvents.length - 1; index >= 0; index -= 1){
        const event = usageEvents[index];
        if (event.tenantId === scope.tenantId && event.workspaceId === scope.workspaceId) {
            usageEvents.splice(index, 1);
            removed += 1;
        }
    }
    activeConnectionsGauge.delete(scopeKey(scope));
    return removed;
}
function listWebhookEvents() {
    return [
        ...webhookEvents
    ];
}
function recordWebhookEvent(event) {
    webhookEvents.push(event);
    persistWebhookEvent(event);
}
function findScopeByStripeCustomer(stripeCustomerId) {
    for (const subscription of subscriptions.values()){
        if (subscription.stripeCustomerId === stripeCustomerId) {
            return {
                tenantId: subscription.tenantId,
                workspaceId: subscription.workspaceId
            };
        }
    }
    return undefined;
}
function applySubscriptionStatusByStripeCustomer(stripeCustomerId, status) {
    const scope = findScopeByStripeCustomer(stripeCustomerId);
    if (!scope) {
        return undefined;
    }
    const key = scopeKey(scope);
    const subscription = subscriptions.get(key);
    if (!subscription) {
        return undefined;
    }
    const updated = {
        ...subscription,
        status,
        updatedAt: nowIso()
    };
    subscriptions.set(key, updated);
    persistSubscription(updated);
    return copySubscription(updated);
}
function listBillingWindows(scope) {
    const windows = new Set();
    for (const event of usageEvents){
        if (event.tenantId !== scope.tenantId || event.workspaceId !== scope.workspaceId) {
            continue;
        }
        windows.add(event.billingWindow);
    }
    return Array.from(windows).sort();
}
function meterEventNameForMetric(metric) {
    const normalized = normalizeUsageMetric(metric);
    if (!normalized) {
        return undefined;
    }
    return resolveStripeMeterEventName(normalized);
}
}),
"[project]/services/autonomy-control-layer/goal-objective-engine/src/service.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "createGoal",
    ()=>createGoal,
    "evaluateGoal",
    ()=>evaluateGoal,
    "getGoal",
    ()=>getGoal,
    "listGoals",
    ()=>listGoals,
    "listGoalsByTenant",
    ()=>listGoalsByTenant,
    "markGoalAtRisk",
    ()=>markGoalAtRisk,
    "pauseGoal",
    ()=>pauseGoal,
    "recordGoalKpi",
    ()=>recordGoalKpi,
    "setGoalPersistenceAdapter",
    ()=>setGoalPersistenceAdapter
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$operations$2d$finance$2d$engine$2f$saas$2d$billing$2d$core$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/services/operations-finance-engine/saas-billing-core/src/service.ts [app-route] (ecmascript)");
;
const goals = new Map();
let goalPersistenceAdapter;
const DEFAULT_SCOPE = {
    tenantId: 'public',
    workspaceId: 'default'
};
function strictRuntime() {
    return process.env.AI_OFFICE_ENFORCE_REAL_MODE === 'true';
}
function normalizeScope(scope) {
    if (strictRuntime() && (!scope?.tenantId || !scope?.workspaceId)) {
        throw new Error('Goal scope requires tenantId and workspaceId in production runtime');
    }
    return {
        tenantId: scope?.tenantId ?? DEFAULT_SCOPE.tenantId,
        workspaceId: scope?.workspaceId ?? DEFAULT_SCOPE.workspaceId,
        agentId: scope?.agentId ?? 'unassigned-agent'
    };
}
function nowIso() {
    return new Date().toISOString();
}
function persistGoal(goal) {
    if (!goalPersistenceAdapter) {
        if (strictRuntime()) {
            throw new Error('Goal persistence adapter is required in production runtime');
        }
        return;
    }
    void goalPersistenceAdapter.upsertGoal(goal);
}
function setGoalPersistenceAdapter(adapter) {
    goalPersistenceAdapter = adapter;
}
function isGoalCompleted(goal) {
    if (goal.comparator === 'gte') {
        return goal.currentValue >= goal.targetValue;
    }
    return goal.currentValue <= goal.targetValue;
}
function createGoal(input) {
    const scope = normalizeScope({
        tenantId: input.tenantId,
        workspaceId: input.workspaceId,
        agentId: input.agentId ?? input.ownerEngineId
    });
    const id = `${scope.tenantId}:${scope.workspaceId}:${input.ownerEngineId}:${Date.now()}:${Math.random().toString(16).slice(2, 8)}`;
    const timestamp = nowIso();
    const goal = {
        id,
        tenantId: scope.tenantId,
        workspaceId: scope.workspaceId,
        agentId: scope.agentId,
        title: input.title,
        ownerEngineId: input.ownerEngineId,
        comparator: input.comparator,
        targetValue: input.targetValue,
        currentValue: 0,
        escalationThresholdPct: input.escalationThresholdPct ?? 0.6,
        budgetCeiling: input.budgetCeiling,
        status: 'active',
        createdAt: timestamp,
        updatedAt: timestamp
    };
    goals.set(goal.id, goal);
    persistGoal(goal);
    return goal;
}
function scopeMatches(goal, scope) {
    if (!scope) {
        return true;
    }
    if (scope.tenantId && goal.tenantId !== scope.tenantId) {
        return false;
    }
    if (scope.workspaceId && goal.workspaceId !== scope.workspaceId) {
        return false;
    }
    if (scope.agentId && goal.agentId !== scope.agentId) {
        return false;
    }
    return true;
}
function getGoal(goalId, scope) {
    const goal = goals.get(goalId);
    if (!goal) {
        return undefined;
    }
    return scopeMatches(goal, scope) ? goal : undefined;
}
function listGoals(scope) {
    return Array.from(goals.values()).filter((goal)=>scopeMatches(goal, scope));
}
function listGoalsByTenant(tenantId) {
    return listGoals({
        tenantId
    });
}
function pauseGoal(goalId, scope) {
    const goal = getGoal(goalId, scope);
    if (!goal) {
        return undefined;
    }
    const updated = {
        ...goal,
        status: 'paused',
        updatedAt: nowIso()
    };
    goals.set(goal.id, updated);
    persistGoal(updated);
    return updated;
}
function markGoalAtRisk(goalId, scope) {
    const goal = getGoal(goalId, scope);
    if (!goal) {
        return undefined;
    }
    const updated = {
        ...goal,
        status: 'at_risk',
        updatedAt: nowIso()
    };
    goals.set(goal.id, updated);
    persistGoal(updated);
    return updated;
}
function recordGoalKpi(goalId, nextValue, scope) {
    const goal = getGoal(goalId, scope);
    if (!goal) {
        return undefined;
    }
    const updated = {
        ...goal,
        currentValue: nextValue,
        updatedAt: nowIso()
    };
    goals.set(goal.id, updated);
    persistGoal(updated);
    return evaluateGoal(goal.id, scope);
}
function evaluateGoal(goalId, scope) {
    const goal = getGoal(goalId, scope);
    if (!goal) {
        return undefined;
    }
    let status = goal.status;
    if (status !== 'paused') {
        if (isGoalCompleted(goal)) {
            status = 'completed';
        } else {
            const progressRatio = goal.targetValue === 0 ? 0 : Math.abs(goal.currentValue / goal.targetValue);
            status = progressRatio < goal.escalationThresholdPct ? 'at_risk' : 'active';
        }
    }
    const updated = {
        ...goal,
        status,
        updatedAt: nowIso()
    };
    if (goal.status !== 'completed' && updated.status === 'completed') {
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$operations$2d$finance$2d$engine$2f$saas$2d$billing$2d$core$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["recordUsage"])({
            tenantId: updated.tenantId,
            workspaceId: updated.workspaceId,
            metric: 'goals_completed',
            quantity: 1,
            source: 'goal-objective-engine',
            note: `Goal completed by ${updated.ownerEngineId}`,
            executionMode: 'real',
            meterToStripe: true
        });
    }
    goals.set(goal.id, updated);
    persistGoal(updated);
    return updated;
}
}),
"[project]/services/autonomy-control-layer/goal-objective-engine/src/controller.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "goalController",
    ()=>goalController
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$goal$2d$objective$2d$engine$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/services/autonomy-control-layer/goal-objective-engine/src/service.ts [app-route] (ecmascript)");
;
const goalController = {
    createGoal: __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$goal$2d$objective$2d$engine$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["createGoal"],
    getGoal: __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$goal$2d$objective$2d$engine$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getGoal"],
    listGoals: __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$goal$2d$objective$2d$engine$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["listGoals"],
    pauseGoal: __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$goal$2d$objective$2d$engine$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["pauseGoal"],
    recordGoalKpi: __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$goal$2d$objective$2d$engine$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["recordGoalKpi"],
    evaluateGoal: __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$goal$2d$objective$2d$engine$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["evaluateGoal"]
};
}),
"[project]/services/autonomy-control-layer/budget-governor/src/controller.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "budgetController",
    ()=>budgetController
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$budget$2d$governor$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/services/autonomy-control-layer/budget-governor/src/service.ts [app-route] (ecmascript)");
;
const budgetController = {
    configureBudget: __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$budget$2d$governor$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["configureBudget"],
    getBudgetState: __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$budget$2d$governor$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getBudgetState"],
    checkBudget: __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$budget$2d$governor$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["checkBudget"],
    commitSpend: __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$budget$2d$governor$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["commitSpend"],
    listBudgetStates: __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$budget$2d$governor$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["listBudgetStates"],
    listSpends: __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$budget$2d$governor$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["listSpends"],
    forecastMonthlyBurn: __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$budget$2d$governor$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["forecastMonthlyBurn"]
};
}),
"[project]/services/operations-finance-engine/saas-billing-core/src/stripe-webhooks.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "computeStripeWebhookSignature",
    ()=>computeStripeWebhookSignature,
    "processStripeWebhook",
    ()=>processStripeWebhook,
    "verifyStripeWebhookSignature",
    ()=>verifyStripeWebhookSignature
]);
var __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$crypto__$5b$external$5d$__$28$node$3a$crypto$2c$__cjs$29$__ = __turbopack_context__.i("[externals]/node:crypto [external] (node:crypto, cjs)");
var __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$operations$2d$finance$2d$engine$2f$saas$2d$billing$2d$core$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/services/operations-finance-engine/saas-billing-core/src/service.ts [app-route] (ecmascript)");
;
;
const processedEventIds = new Set();
function mapSubscriptionStatus(input) {
    switch(input){
        case 'active':
            return 'active';
        case 'trialing':
            return 'trialing';
        case 'past_due':
        case 'unpaid':
            return 'past_due';
        case 'canceled':
        case 'incomplete_expired':
            return 'canceled';
        default:
            return 'active';
    }
}
function parseSignatureHeader(header) {
    const parts = header.split(',').map((part)=>part.trim());
    const timestamp = parts.find((part)=>part.startsWith('t='))?.slice(2);
    const signature = parts.find((part)=>part.startsWith('v1='))?.slice(3);
    if (!timestamp || !signature) {
        throw new Error('Invalid Stripe signature header format');
    }
    return {
        timestamp,
        signature
    };
}
function computeStripeWebhookSignature(payload, timestamp, secret) {
    return (0, __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$crypto__$5b$external$5d$__$28$node$3a$crypto$2c$__cjs$29$__["createHmac"])('sha256', secret).update(`${timestamp}.${payload}`).digest('hex');
}
function verifyStripeWebhookSignature(input) {
    try {
        const { timestamp, signature } = parseSignatureHeader(input.signatureHeader);
        const expected = computeStripeWebhookSignature(input.payload, timestamp, input.signingSecret);
        const expectedBuffer = Buffer.from(expected);
        const actualBuffer = Buffer.from(signature);
        if (expectedBuffer.length !== actualBuffer.length || !(0, __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$crypto__$5b$external$5d$__$28$node$3a$crypto$2c$__cjs$29$__["timingSafeEqual"])(expectedBuffer, actualBuffer)) {
            return {
                valid: false,
                reason: 'Invalid Stripe signature'
            };
        }
        const toleranceSec = input.toleranceSec ?? 300;
        const nowSec = input.nowSec ?? Math.floor(Date.now() / 1000);
        const eventTimestamp = Number(timestamp);
        if (!Number.isFinite(eventTimestamp)) {
            return {
                valid: false,
                reason: 'Invalid Stripe signature timestamp'
            };
        }
        if (Math.abs(nowSec - eventTimestamp) > toleranceSec) {
            return {
                valid: false,
                reason: 'Stripe signature timestamp outside tolerance window'
            };
        }
        return {
            valid: true
        };
    } catch (error) {
        return {
            valid: false,
            reason: error instanceof Error ? error.message : 'Stripe signature verification failed'
        };
    }
}
function maybeUpdatePlanFromMetadata(customerId, metadata) {
    const requestedPlan = (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$operations$2d$finance$2d$engine$2f$saas$2d$billing$2d$core$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["normalizeBillingPlan"])(metadata?.plan);
    if (!requestedPlan) {
        return;
    }
    const scope = (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$operations$2d$finance$2d$engine$2f$saas$2d$billing$2d$core$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["findScopeByStripeCustomer"])(customerId);
    if (!scope) {
        return;
    }
    const existing = (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$operations$2d$finance$2d$engine$2f$saas$2d$billing$2d$core$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getSubscription"])(scope);
    if (!existing) {
        return;
    }
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$operations$2d$finance$2d$engine$2f$saas$2d$billing$2d$core$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["upsertSubscription"])({
        tenantId: existing.tenantId,
        workspaceId: existing.workspaceId,
        plan: requestedPlan,
        status: existing.status,
        stripeCustomerId: existing.stripeCustomerId,
        hardThrottle: existing.hardThrottle,
        limits: existing.limits,
        overageRates: existing.overageRates
    });
}
function processStripeWebhook(input) {
    const signatureCheck = verifyStripeWebhookSignature({
        payload: input.payload,
        signatureHeader: input.signatureHeader,
        signingSecret: input.signingSecret
    });
    if (!signatureCheck.valid) {
        return {
            accepted: false,
            duplicate: false,
            reason: signatureCheck.reason ?? 'Invalid signature'
        };
    }
    const event = JSON.parse(input.payload);
    if (!event.id || !event.type) {
        return {
            accepted: false,
            duplicate: false,
            reason: 'Stripe event missing id or type'
        };
    }
    if (processedEventIds.has(event.id)) {
        return {
            accepted: true,
            duplicate: true,
            eventId: event.id,
            eventType: event.type,
            reason: 'Duplicate event ignored'
        };
    }
    processedEventIds.add(event.id);
    const customerId = event.data?.object?.customer;
    let reason = 'Event type not handled';
    switch(event.type){
        case 'invoice.paid':
            if (customerId) {
                (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$operations$2d$finance$2d$engine$2f$saas$2d$billing$2d$core$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["applySubscriptionStatusByStripeCustomer"])(customerId, 'active');
            }
            reason = 'Invoice payment applied';
            break;
        case 'invoice.payment_failed':
        case 'payment_failed':
            if (customerId) {
                (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$operations$2d$finance$2d$engine$2f$saas$2d$billing$2d$core$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["applySubscriptionStatusByStripeCustomer"])(customerId, 'past_due');
            }
            reason = 'Payment failure applied';
            break;
        case 'customer.subscription.updated':
        case 'subscription.updated':
            if (customerId) {
                const mapped = mapSubscriptionStatus(event.data?.object?.status);
                (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$operations$2d$finance$2d$engine$2f$saas$2d$billing$2d$core$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["applySubscriptionStatusByStripeCustomer"])(customerId, mapped);
                maybeUpdatePlanFromMetadata(customerId, event.data?.object?.metadata);
            }
            reason = 'Subscription update applied';
            break;
        default:
            reason = `Unhandled event type: ${event.type}`;
            break;
    }
    const scope = customerId ? (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$operations$2d$finance$2d$engine$2f$saas$2d$billing$2d$core$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["findScopeByStripeCustomer"])(customerId) : undefined;
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$operations$2d$finance$2d$engine$2f$saas$2d$billing$2d$core$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["recordWebhookEvent"])({
        id: event.id,
        type: event.type,
        tenantId: scope?.tenantId,
        workspaceId: scope?.workspaceId,
        stripeCustomerId: customerId,
        handled: true,
        timestamp: new Date((event.created ?? Math.floor(Date.now() / 1000)) * 1000).toISOString()
    });
    return {
        accepted: true,
        duplicate: false,
        eventId: event.id,
        eventType: event.type,
        reason
    };
}
}),
"[project]/services/operations-finance-engine/saas-billing-core/src/controller.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "saasBillingCoreController",
    ()=>saasBillingCoreController
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$operations$2d$finance$2d$engine$2f$saas$2d$billing$2d$core$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/services/operations-finance-engine/saas-billing-core/src/service.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$operations$2d$finance$2d$engine$2f$saas$2d$billing$2d$core$2f$src$2f$stripe$2d$webhooks$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/services/operations-finance-engine/saas-billing-core/src/stripe-webhooks.ts [app-route] (ecmascript)");
;
;
const saasBillingCoreController = {
    upsertSubscription: __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$operations$2d$finance$2d$engine$2f$saas$2d$billing$2d$core$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["upsertSubscription"],
    getSubscription: __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$operations$2d$finance$2d$engine$2f$saas$2d$billing$2d$core$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getSubscription"],
    listSubscriptions: __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$operations$2d$finance$2d$engine$2f$saas$2d$billing$2d$core$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["listSubscriptions"],
    linkStripeCustomer: __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$operations$2d$finance$2d$engine$2f$saas$2d$billing$2d$core$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["linkStripeCustomer"],
    recordUsage: __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$operations$2d$finance$2d$engine$2f$saas$2d$billing$2d$core$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["recordUsage"],
    listUsageEvents: __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$operations$2d$finance$2d$engine$2f$saas$2d$billing$2d$core$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["listUsageEvents"],
    getUsageSummary: __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$operations$2d$finance$2d$engine$2f$saas$2d$billing$2d$core$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getUsageSummary"],
    estimateBillPreview: __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$operations$2d$finance$2d$engine$2f$saas$2d$billing$2d$core$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["estimateBillPreview"],
    getThrottleState: __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$operations$2d$finance$2d$engine$2f$saas$2d$billing$2d$core$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getThrottleState"],
    resetUsageWindow: __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$operations$2d$finance$2d$engine$2f$saas$2d$billing$2d$core$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["resetUsageWindow"],
    getPlanLibrary: __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$operations$2d$finance$2d$engine$2f$saas$2d$billing$2d$core$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getPlanLibrary"],
    usageDashboard: __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$operations$2d$finance$2d$engine$2f$saas$2d$billing$2d$core$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["usageDashboard"],
    setConnectionsActive: __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$operations$2d$finance$2d$engine$2f$saas$2d$billing$2d$core$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["setConnectionsActive"],
    createBillingPortalSession: __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$operations$2d$finance$2d$engine$2f$saas$2d$billing$2d$core$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["createBillingPortalSession"],
    detectUsageAnomalies: __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$operations$2d$finance$2d$engine$2f$saas$2d$billing$2d$core$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["detectUsageAnomalies"],
    reconcileStripeMeterEvents: __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$operations$2d$finance$2d$engine$2f$saas$2d$billing$2d$core$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["reconcileStripeMeterEvents"],
    enforceQuotaWithBudgetGovernor: __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$operations$2d$finance$2d$engine$2f$saas$2d$billing$2d$core$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["enforceQuotaWithBudgetGovernor"],
    listWebhookEvents: __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$operations$2d$finance$2d$engine$2f$saas$2d$billing$2d$core$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["listWebhookEvents"],
    verifyStripeWebhookSignature: __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$operations$2d$finance$2d$engine$2f$saas$2d$billing$2d$core$2f$src$2f$stripe$2d$webhooks$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["verifyStripeWebhookSignature"],
    processStripeWebhook: __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$operations$2d$finance$2d$engine$2f$saas$2d$billing$2d$core$2f$src$2f$stripe$2d$webhooks$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["processStripeWebhook"],
    setBillingPersistenceAdapter: __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$operations$2d$finance$2d$engine$2f$saas$2d$billing$2d$core$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["setBillingPersistenceAdapter"]
};
}),
"[project]/apps/frontend/lib/backend/auth.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "createJwtToken",
    ()=>createJwtToken,
    "getBearerOrCookieToken",
    ()=>getBearerOrCookieToken,
    "hashPassword",
    ()=>hashPassword,
    "tenantScopeFromClaims",
    ()=>tenantScopeFromClaims,
    "verifyPassword",
    ()=>verifyPassword,
    "verifyRequestClaims",
    ()=>verifyRequestClaims
]);
var __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$crypto__$5b$external$5d$__$28$node$3a$crypto$2c$__cjs$29$__ = __turbopack_context__.i("[externals]/node:crypto [external] (node:crypto, cjs)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$gateway$2d$middleware$2f$src$2f$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/gateway-middleware/src/auth.ts [app-route] (ecmascript)");
;
;
function derivePasswordHash(password, salt) {
    return (0, __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$crypto__$5b$external$5d$__$28$node$3a$crypto$2c$__cjs$29$__["scryptSync"])(password, salt, 64).toString('hex');
}
function hashPassword(password) {
    const normalized = password.trim();
    if (normalized.length < 8) {
        throw new Error('Password must be at least 8 characters');
    }
    const salt = (0, __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$crypto__$5b$external$5d$__$28$node$3a$crypto$2c$__cjs$29$__["randomBytes"])(16).toString('hex');
    const hash = derivePasswordHash(normalized, salt);
    return `${salt}:${hash}`;
}
function verifyPassword(password, storedHash) {
    const [salt, expectedHash] = storedHash.split(':');
    if (!salt || !expectedHash) {
        return false;
    }
    const actualHash = derivePasswordHash(password.trim(), salt);
    const expected = Buffer.from(expectedHash, 'hex');
    const actual = Buffer.from(actualHash, 'hex');
    if (expected.length !== actual.length) {
        return false;
    }
    return (0, __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$crypto__$5b$external$5d$__$28$node$3a$crypto$2c$__cjs$29$__["timingSafeEqual"])(expected, actual);
}
function createJwtToken(input) {
    const now = Math.floor(Date.now() / 1000);
    const exp = now + (input.expiresInSeconds ?? 60 * 60 * 24 * 7);
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$gateway$2d$middleware$2f$src$2f$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["signJwtHs256"])({
        sub: input.userId,
        email: input.email,
        name: input.name,
        tenantId: input.tenantId,
        workspaceId: input.workspaceId,
        roles: input.roles,
        iat: now,
        exp
    }, input.secret);
}
function parseCookieHeader(header) {
    if (!header) {
        return {};
    }
    const pairs = header.split(';');
    const result = {};
    for (const pair of pairs){
        const [rawKey, ...rawValue] = pair.trim().split('=');
        if (!rawKey) {
            continue;
        }
        result[rawKey] = decodeURIComponent(rawValue.join('='));
    }
    return result;
}
function getBearerOrCookieToken(request) {
    const authorization = request.headers.get('authorization') ?? '';
    if (authorization.toLowerCase().startsWith('bearer ')) {
        return authorization.slice('bearer '.length).trim();
    }
    const cookies = parseCookieHeader(request.headers.get('cookie'));
    return cookies.ao_auth_token;
}
function verifyRequestClaims(request, secret) {
    const token = getBearerOrCookieToken(request);
    if (!token) {
        throw new Error('Missing authentication token');
    }
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$gateway$2d$middleware$2f$src$2f$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["verifyJwtHs256"])(token, secret);
}
function tenantScopeFromClaims(claims) {
    return {
        tenantId: claims.tenantId,
        workspaceId: claims.workspaceId
    };
}
}),
"[project]/packages/agent-framework/src/agent-registry.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "AgentRegistry",
    ()=>AgentRegistry,
    "agentRegistry",
    ()=>agentRegistry,
    "normalizeScope",
    ()=>normalizeScope
]);
const DEFAULT_SCOPE = {
    tenantId: 'public',
    workspaceId: 'default'
};
function normalizeScope(scope) {
    return {
        tenantId: scope?.tenantId ?? DEFAULT_SCOPE.tenantId,
        workspaceId: scope?.workspaceId ?? DEFAULT_SCOPE.workspaceId
    };
}
function withScope(profile) {
    const scope = normalizeScope(profile);
    return {
        ...profile,
        tenantId: scope.tenantId,
        workspaceId: scope.workspaceId
    };
}
function profileKey(input) {
    const scope = normalizeScope(input);
    return `${scope.tenantId}:${scope.workspaceId}:${input.id}`;
}
class AgentRegistry {
    profiles = new Map();
    register(profile) {
        const scoped = withScope(profile);
        this.profiles.set(profileKey(scoped), scoped);
        return scoped;
    }
    get(agentId, scope) {
        return this.profiles.get(profileKey({
            id: agentId,
            ...scope
        }));
    }
    list(scope) {
        if (!scope?.tenantId && !scope?.workspaceId) {
            return Array.from(this.profiles.values());
        }
        const normalized = normalizeScope(scope);
        return Array.from(this.profiles.values()).filter((profile)=>profile.tenantId === normalized.tenantId && profile.workspaceId === normalized.workspaceId);
    }
    listByTenant(tenantId) {
        return Array.from(this.profiles.values()).filter((profile)=>profile.tenantId === tenantId);
    }
    findByCapability(capability, scope) {
        return this.list(scope).filter((profile)=>profile.capabilities.includes(capability));
    }
    setEnabled(agentId, enabled, scope) {
        const existing = this.get(agentId, scope);
        if (!existing) {
            return undefined;
        }
        const updated = {
            ...existing,
            enabled
        };
        this.profiles.set(profileKey(updated), updated);
        return updated;
    }
}
const agentRegistry = new AgentRegistry();
}),
"[project]/packages/agent-framework/src/autonomy-levels.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "AUTONOMY_LABELS",
    ()=>AUTONOMY_LABELS,
    "boundaryForLevel",
    ()=>boundaryForLevel,
    "evaluateToolkitEligibility",
    ()=>evaluateToolkitEligibility,
    "requiredToolkitGroupsForEngine",
    ()=>requiredToolkitGroupsForEngine,
    "requiredToolkitsForEngine",
    ()=>requiredToolkitsForEngine
]);
const AUTONOMY_LABELS = {
    1: 'advisory',
    2: 'semi-autonomous',
    3: 'fully-autonomous',
    4: 'strategic-autonomous'
};
const ENGINE_TOOLKIT_REQUIREMENTS = {
    'paid-ads': [
        'googleads',
        'meta_ads'
    ],
    'outreach-communication': [
        'gmail',
        'linkedin',
        'whatsapp_business',
        'slack'
    ],
    'lead-intelligence': [
        'hubspot',
        'salesforce',
        'apollo'
    ],
    'sales-execution': [
        'hubspot',
        'salesforce',
        'gmail'
    ],
    'content-social': [
        'linkedin',
        'instagram',
        'x'
    ],
    'finance-billing': [
        'stripe'
    ]
};
const ENGINE_TOOLKIT_REQUIREMENT_GROUPS = {
    'fullstack-dev': [
        [
            'github'
        ],
        [
            'linear',
            'jira'
        ],
        [
            'vercel',
            'netlify'
        ],
        [
            'supabase'
        ]
    ],
    'devops-reliability': [
        [
            'github'
        ],
        [
            'vercel',
            'netlify'
        ]
    ],
    'performance-security': [
        [
            'vercel',
            'netlify'
        ]
    ],
    'ai-engineering': [
        [
            'github'
        ]
    ],
    'design-ux': [
        [
            'figma'
        ],
        [
            'notion'
        ]
    ],
    'multimedia-creation': [
        [
            'google_drive'
        ],
        [
            'notion'
        ]
    ],
    'brand-identity': [
        [
            'notion'
        ]
    ],
    'business-operations': [
        [
            'asana',
            'clickup'
        ]
    ],
    'hr-talent': [
        [
            'bamboohr',
            'ashby'
        ]
    ],
    'supply-chain': [
        [
            'shopify',
            'google_sheets',
            'airtable',
            'supabase'
        ],
        [
            'quickbooks',
            'xero'
        ]
    ],
    'trade-logistics': [
        [
            'shippo',
            'easypost'
        ]
    ],
    'hospitality-management': [
        [
            'cloudbeds',
            'google_calendar',
            'calendly'
        ]
    ]
};
function boundaryForLevel(level) {
    switch(level){
        case 1:
            return {
                level,
                label: AUTONOMY_LABELS[level],
                canExecute: false,
                canReallocateBudget: false,
                canModifyGoals: false
            };
        case 2:
            return {
                level,
                label: AUTONOMY_LABELS[level],
                canExecute: true,
                canReallocateBudget: false,
                canModifyGoals: false
            };
        case 3:
            return {
                level,
                label: AUTONOMY_LABELS[level],
                canExecute: true,
                canReallocateBudget: true,
                canModifyGoals: false
            };
        case 4:
            return {
                level,
                label: AUTONOMY_LABELS[level],
                canExecute: true,
                canReallocateBudget: true,
                canModifyGoals: true
            };
    }
}
function requiredToolkitsForEngine(engineId) {
    const strict = ENGINE_TOOLKIT_REQUIREMENTS[engineId] ?? [];
    const grouped = ENGINE_TOOLKIT_REQUIREMENT_GROUPS[engineId] ?? [];
    const merged = [
        ...strict,
        ...grouped.flatMap((group)=>group)
    ];
    return Array.from(new Set(merged));
}
function requiredToolkitGroupsForEngine(engineId) {
    const strict = ENGINE_TOOLKIT_REQUIREMENTS[engineId] ?? [];
    const grouped = ENGINE_TOOLKIT_REQUIREMENT_GROUPS[engineId] ?? [];
    const strictGroups = strict.map((toolkit)=>[
            toolkit
        ]);
    return [
        ...strictGroups,
        ...grouped
    ];
}
function evaluateToolkitEligibility(input) {
    const groups = requiredToolkitGroupsForEngine(input.engineId);
    if (groups.length === 0) {
        return {
            allowed: true,
            requiredToolkits: [],
            connectedToolkits: [
                ...input.connectedToolkits
            ],
            missingToolkits: [],
            reason: 'No external toolkit requirements for engine'
        };
    }
    const connected = new Set(input.connectedToolkits);
    const missing = groups.filter((group)=>!group.some((toolkit)=>connected.has(toolkit))).map((group)=>group.join('|'));
    if (missing.length > 0) {
        return {
            allowed: false,
            requiredToolkits: requiredToolkitsForEngine(input.engineId),
            connectedToolkits: [
                ...input.connectedToolkits
            ],
            missingToolkits: missing,
            reason: `Missing required toolkits: ${missing.join(', ')}`
        };
    }
    return {
        allowed: true,
        requiredToolkits: requiredToolkitsForEngine(input.engineId),
        connectedToolkits: [
            ...input.connectedToolkits
        ],
        missingToolkits: [],
        reason: 'All required toolkits are connected'
    };
}
}),
"[project]/packages/composio-integration/src/types.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([]);
;
}),
"[externals]/node:module [external] (node:module, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("node:module", () => require("node:module"));

module.exports = mod;
}),
"[externals]/os [external] (os, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("os", () => require("os"));

module.exports = mod;
}),
"[externals]/tty [external] (tty, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("tty", () => require("tty"));

module.exports = mod;
}),
"[externals]/node:fs [external] (node:fs, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("node:fs", () => require("node:fs"));

module.exports = mod;
}),
"[externals]/node:os [external] (node:os, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("node:os", () => require("node:os"));

module.exports = mod;
}),
"[externals]/node:path [external] (node:path, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("node:path", () => require("node:path"));

module.exports = mod;
}),
"[project]/packages/composio-integration/src/composio-client.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "getComposioClient",
    ()=>getComposioClient,
    "setComposioClientForTests",
    ()=>setComposioClientForTests
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f40$composio$2b$core$40$0$2e$6$2e$3_zod$40$4$2e$3$2e$6$2f$node_modules$2f40$composio$2f$core$2f$dist$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/@composio+core@0.6.3_zod@4.3.6/node_modules/@composio/core/dist/index.mjs [app-route] (ecmascript) <locals>");
;
let singleton;
function composioApiKey() {
    const key = process.env.COMPOSIO_API_KEY?.trim();
    if (!key) {
        throw new Error('COMPOSIO_API_KEY is not configured. Production runtime requires a real Composio provider.');
    }
    return key;
}
function getComposioClient() {
    if (singleton) {
        return singleton;
    }
    const client = new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f40$composio$2b$core$40$0$2e$6$2e$3_zod$40$4$2e$3$2e$6$2f$node_modules$2f40$composio$2f$core$2f$dist$2f$index$2e$mjs__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__["Composio"]({
        apiKey: composioApiKey(),
        allowTracking: false,
        host: 'ai-office-os'
    });
    singleton = client;
    return singleton;
}
function setComposioClientForTests(client) {
    singleton = client;
}
}),
"[project]/packages/job-queue/src/job-types.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "tenantDlqName",
    ()=>tenantDlqName,
    "tenantQueueName",
    ()=>tenantQueueName
]);
function tenantQueueName(scope) {
    return `tenant:${scope.tenantId}:workspace:${scope.workspaceId}:external-actions`;
}
function tenantDlqName(scope) {
    return `tenant:${scope.tenantId}:workspace:${scope.workspaceId}:external-actions:dlq`;
}
}),
"[project]/packages/job-queue/src/retry-policies.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "RETRY_POLICIES",
    ()=>RETRY_POLICIES,
    "buildJobOptions",
    ()=>buildJobOptions,
    "resolveBullMqPriority",
    ()=>resolveBullMqPriority,
    "resolveRetryPolicy",
    ()=>resolveRetryPolicy
]);
const RETRY_POLICIES = {
    critical: {
        attempts: 5,
        initialBackoffMs: 1_000,
        maxBackoffMs: 20_000,
        timeoutMs: 120_000
    },
    high: {
        attempts: 4,
        initialBackoffMs: 1_500,
        maxBackoffMs: 25_000,
        timeoutMs: 120_000
    },
    normal: {
        attempts: 3,
        initialBackoffMs: 2_000,
        maxBackoffMs: 30_000,
        timeoutMs: 120_000
    },
    low: {
        attempts: 3,
        initialBackoffMs: 2_500,
        maxBackoffMs: 40_000,
        timeoutMs: 180_000
    }
};
const PRIORITY_VALUE = {
    critical: 1,
    high: 2,
    normal: 5,
    low: 10
};
function resolveRetryPolicy(priority) {
    return RETRY_POLICIES[priority];
}
function resolveBullMqPriority(priority) {
    return PRIORITY_VALUE[priority];
}
function buildJobOptions(input) {
    const policy = resolveRetryPolicy(input.priority);
    return {
        attempts: policy.attempts,
        backoff: {
            type: 'exponential',
            delay: policy.initialBackoffMs
        },
        priority: resolveBullMqPriority(input.priority),
        removeOnComplete: {
            age: 24 * 60 * 60,
            count: 1_000
        },
        removeOnFail: {
            age: 7 * 24 * 60 * 60,
            count: 2_000
        },
        repeat: input.repeatEveryMs ? {
            every: Math.max(10_000, input.repeatEveryMs)
        } : undefined
    };
}
}),
"[externals]/child_process [external] (child_process, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("child_process", () => require("child_process"));

module.exports = mod;
}),
"[externals]/net [external] (net, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("net", () => require("net"));

module.exports = mod;
}),
"[externals]/worker_threads [external] (worker_threads, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("worker_threads", () => require("worker_threads"));

module.exports = mod;
}),
"[externals]/events [external] (events, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("events", () => require("events"));

module.exports = mod;
}),
"[externals]/path [external] (path, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("path", () => require("path"));

module.exports = mod;
}),
"[externals]/assert [external] (assert, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("assert", () => require("assert"));

module.exports = mod;
}),
"[externals]/util [external] (util, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("util", () => require("util"));

module.exports = mod;
}),
"[externals]/fs [external] (fs, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("fs", () => require("fs"));

module.exports = mod;
}),
"[externals]/url [external] (url, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("url", () => require("url"));

module.exports = mod;
}),
"[externals]/stream [external] (stream, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("stream", () => require("stream"));

module.exports = mod;
}),
"[externals]/crypto [external] (crypto, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("crypto", () => require("crypto"));

module.exports = mod;
}),
"[externals]/dns [external] (dns, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("dns", () => require("dns"));

module.exports = mod;
}),
"[externals]/tls [external] (tls, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("tls", () => require("tls"));

module.exports = mod;
}),
"[externals]/buffer [external] (buffer, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("buffer", () => require("buffer"));

module.exports = mod;
}),
"[externals]/string_decoder [external] (string_decoder, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("string_decoder", () => require("string_decoder"));

module.exports = mod;
}),
"[externals]/module [external] (module, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("module", () => require("module"));

module.exports = mod;
}),
"[externals]/perf_hooks [external] (perf_hooks, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("perf_hooks", () => require("perf_hooks"));

module.exports = mod;
}),
"[externals]/http [external] (http, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("http", () => require("http"));

module.exports = mod;
}),
"[externals]/https [external] (https, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("https", () => require("https"));

module.exports = mod;
}),
"[externals]/zlib [external] (zlib, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("zlib", () => require("zlib"));

module.exports = mod;
}),
"[externals]/async_hooks [external] (async_hooks, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("async_hooks", () => require("async_hooks"));

module.exports = mod;
}),
"[externals]/process [external] (process, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("process", () => require("process"));

module.exports = mod;
}),
"[externals]/http2 [external] (http2, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("http2", () => require("http2"));

module.exports = mod;
}),
"[project]/packages/observability-plane/src/observability.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "getAutonomyThrottleState",
    ()=>getAutonomyThrottleState,
    "getSloSnapshot",
    ()=>getSloSnapshot,
    "initializeObservability",
    ()=>initializeObservability,
    "listSloSnapshots",
    ()=>listSloSnapshots,
    "recordActionExecution",
    ()=>recordActionExecution,
    "recordCycleExecution",
    ()=>recordCycleExecution,
    "recordKnowledgeGraphWrite",
    ()=>recordKnowledgeGraphWrite,
    "recordQueueMetric",
    ()=>recordQueueMetric,
    "resetObservabilityForTests",
    ()=>resetObservabilityForTests,
    "shouldPauseNonCriticalAgent",
    ()=>shouldPauseNonCriticalAgent,
    "shutdownObservability",
    ()=>shutdownObservability,
    "startTelemetrySpan",
    ()=>startTelemetrySpan,
    "withTelemetrySpan",
    ()=>withTelemetrySpan
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f40$opentelemetry$2b$api$40$1$2e$9$2e$0$2f$node_modules$2f40$opentelemetry$2f$api$2f$build$2f$esm$2f$metrics$2d$api$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/@opentelemetry+api@1.9.0/node_modules/@opentelemetry/api/build/esm/metrics-api.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f40$opentelemetry$2b$api$40$1$2e$9$2e$0$2f$node_modules$2f40$opentelemetry$2f$api$2f$build$2f$esm$2f$trace$2d$api$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/@opentelemetry+api@1.9.0/node_modules/@opentelemetry/api/build/esm/trace-api.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f40$opentelemetry$2b$api$40$1$2e$9$2e$0$2f$node_modules$2f40$opentelemetry$2f$api$2f$build$2f$esm$2f$trace$2f$status$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/@opentelemetry+api@1.9.0/node_modules/@opentelemetry/api/build/esm/trace/status.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f40$opentelemetry$2b$exporter$2d$metrics$2d$otlp$2d$http$40$0$2e$53$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0$2f$node_modules$2f40$opentelemetry$2f$exporter$2d$metrics$2d$otlp$2d$http$2f$build$2f$esm$2f$platform$2f$node$2f$OTLPMetricExporter$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/@opentelemetry+exporter-metrics-otlp-http@0.53.0_@opentelemetry+api@1.9.0/node_modules/@opentelemetry/exporter-metrics-otlp-http/build/esm/platform/node/OTLPMetricExporter.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f40$opentelemetry$2b$exporter$2d$trace$2d$otlp$2d$http$40$0$2e$53$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0$2f$node_modules$2f40$opentelemetry$2f$exporter$2d$trace$2d$otlp$2d$http$2f$build$2f$esm$2f$platform$2f$node$2f$OTLPTraceExporter$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/@opentelemetry+exporter-trace-otlp-http@0.53.0_@opentelemetry+api@1.9.0/node_modules/@opentelemetry/exporter-trace-otlp-http/build/esm/platform/node/OTLPTraceExporter.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f40$opentelemetry$2b$resources$40$1$2e$26$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0$2f$node_modules$2f40$opentelemetry$2f$resources$2f$build$2f$esm$2f$Resource$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/@opentelemetry+resources@1.26.0_@opentelemetry+api@1.9.0/node_modules/@opentelemetry/resources/build/esm/Resource.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f40$opentelemetry$2b$sdk$2d$node$40$0$2e$53$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0$2f$node_modules$2f40$opentelemetry$2f$sdk$2d$node$2f$build$2f$src$2f$index$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/@opentelemetry+sdk-node@0.53.0_@opentelemetry+api@1.9.0/node_modules/@opentelemetry/sdk-node/build/src/index.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f40$opentelemetry$2b$sdk$2d$metrics$40$1$2e$26$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0$2f$node_modules$2f40$opentelemetry$2f$sdk$2d$metrics$2f$build$2f$esm$2f$export$2f$ConsoleMetricExporter$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/@opentelemetry+sdk-metrics@1.26.0_@opentelemetry+api@1.9.0/node_modules/@opentelemetry/sdk-metrics/build/esm/export/ConsoleMetricExporter.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f40$opentelemetry$2b$sdk$2d$metrics$40$1$2e$26$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0$2f$node_modules$2f40$opentelemetry$2f$sdk$2d$metrics$2f$build$2f$esm$2f$export$2f$PeriodicExportingMetricReader$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/@opentelemetry+sdk-metrics@1.26.0_@opentelemetry+api@1.9.0/node_modules/@opentelemetry/sdk-metrics/build/esm/export/PeriodicExportingMetricReader.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f40$opentelemetry$2b$sdk$2d$trace$2d$base$40$1$2e$26$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0$2f$node_modules$2f40$opentelemetry$2f$sdk$2d$trace$2d$base$2f$build$2f$esm$2f$export$2f$ConsoleSpanExporter$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/@opentelemetry+sdk-trace-base@1.26.0_@opentelemetry+api@1.9.0/node_modules/@opentelemetry/sdk-trace-base/build/esm/export/ConsoleSpanExporter.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f40$opentelemetry$2b$semantic$2d$conventions$40$1$2e$27$2e$0$2f$node_modules$2f40$opentelemetry$2f$semantic$2d$conventions$2f$build$2f$esm$2f$resource$2f$SemanticResourceAttributes$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/@opentelemetry+semantic-conventions@1.27.0/node_modules/@opentelemetry/semantic-conventions/build/esm/resource/SemanticResourceAttributes.js [app-route] (ecmascript)");
;
;
;
;
;
;
;
;
const meter = __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f40$opentelemetry$2b$api$40$1$2e$9$2e$0$2f$node_modules$2f40$opentelemetry$2f$api$2f$build$2f$esm$2f$metrics$2d$api$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["metrics"].getMeter('ai-office-os.observability', '0.1.0');
const tracer = __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f40$opentelemetry$2b$api$40$1$2e$9$2e$0$2f$node_modules$2f40$opentelemetry$2f$api$2f$build$2f$esm$2f$trace$2d$api$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["trace"].getTracer('ai-office-os.observability', '0.1.0');
const defaultWindowMs = 15 * 60 * 1000;
const ACTION_SUCCESS_MIN = 0.95;
const FALLBACK_RATE_MAX = 0.10;
const MEAN_CYCLE_TIME_MAX_SECONDS = 300;
const FALLBACK_RATE_THROTTLE = 0.20;
const ERROR_RATE_THROTTLE = 0.15;
const scopeWindows = new Map();
const throttleStateByScope = new Map();
let instrumentRegistry;
let gaugesRegistered = false;
let sdk;
let sdkInitPromise;
function nowIso() {
    return new Date().toISOString();
}
function windowMs() {
    const parsed = Number(process.env.OBSERVABILITY_WINDOW_MS ?? defaultWindowMs);
    if (!Number.isFinite(parsed) || parsed <= 0) {
        return defaultWindowMs;
    }
    return parsed;
}
function asNumber(value) {
    if (!Number.isFinite(value)) {
        return 0;
    }
    return Number(value.toFixed(6));
}
function nonEmpty(value) {
    if (!value || value.trim().length === 0) {
        return undefined;
    }
    return value;
}
function scopeKey(scope) {
    return `${scope.tenantId ?? 'public'}:${scope.workspaceId ?? 'default'}`;
}
function telemetryEnabled() {
    const explicit = process.env.OTEL_ENABLED;
    if (explicit === 'true') {
        return true;
    }
    if (explicit === 'false') {
        return false;
    }
    return Boolean(process.env.OTEL_EXPORTER_OTLP_ENDPOINT || process.env.OTEL_CONSOLE_EXPORTER === 'true');
}
function endpointUrl(base, suffix) {
    const trimmed = base.endsWith('/') ? base.slice(0, -1) : base;
    if (trimmed.endsWith('/v1/traces') || trimmed.endsWith('/v1/metrics')) {
        return trimmed;
    }
    return `${trimmed}/${suffix}`;
}
function emitStructured(event, payload) {
    if (process.env.OBSERVABILITY_STRUCTURED_LOGS === 'false') {
        return;
    }
    console.log(JSON.stringify({
        level: 'info',
        source: 'observability-plane',
        event,
        timestamp: nowIso(),
        ...payload
    }));
}
function toTelemetryAttributes(scope) {
    const attributes = {};
    const tenantId = nonEmpty(scope?.tenantId);
    if (tenantId) {
        attributes.tenant_id = tenantId;
    }
    const workspaceId = nonEmpty(scope?.workspaceId);
    if (workspaceId) {
        attributes.workspace_id = workspaceId;
    }
    const agentId = nonEmpty(scope?.agentId);
    if (agentId) {
        attributes.agent_id = agentId;
    }
    const goalId = nonEmpty(scope?.goalId);
    if (goalId) {
        attributes.goal_id = goalId;
    }
    const objectiveId = nonEmpty(scope?.objectiveId);
    if (objectiveId) {
        attributes.objective_id = objectiveId;
    }
    const actionType = nonEmpty(scope?.actionType);
    if (actionType) {
        attributes.action_type = actionType;
    }
    const toolkitSlug = nonEmpty(scope?.toolkitSlug);
    if (toolkitSlug) {
        attributes.toolkit_slug = toolkitSlug;
    }
    const executionMode = nonEmpty(scope?.executionMode);
    if (executionMode) {
        attributes.execution_mode = executionMode;
    }
    return attributes;
}
function ensureScopeWindow(scope) {
    const key = scopeKey(scope);
    const existing = scopeWindows.get(key);
    const startedAtMs = Date.now();
    if (!existing) {
        const fresh = {
            tenantId: scope.tenantId ?? 'public',
            workspaceId: scope.workspaceId ?? 'default',
            windowStartedAtMs: startedAtMs,
            actions: 0,
            successfulActions: 0,
            fallbackActions: 0,
            errors: 0,
            cycles: 0,
            cycleDurationMsTotal: 0,
            spendTotal: 0
        };
        scopeWindows.set(key, fresh);
        return fresh;
    }
    if (startedAtMs - existing.windowStartedAtMs > windowMs()) {
        existing.windowStartedAtMs = startedAtMs;
        existing.actions = 0;
        existing.successfulActions = 0;
        existing.fallbackActions = 0;
        existing.errors = 0;
        existing.cycles = 0;
        existing.cycleDurationMsTotal = 0;
        existing.spendTotal = 0;
    }
    return existing;
}
function computeSlo(window) {
    const actions = Math.max(window.actions, 0);
    const successful = Math.max(window.successfulActions, 0);
    const fallback = Math.max(window.fallbackActions, 0);
    const errors = Math.max(window.errors, 0);
    const cycles = Math.max(window.cycles, 0);
    const actionSuccessRate = actions > 0 ? successful / actions : 1;
    const fallbackRate = actions > 0 ? fallback / actions : 0;
    const errorRate = actions > 0 ? errors / actions : 0;
    const meanCycleTimeSeconds = cycles > 0 ? window.cycleDurationMsTotal / cycles / 1_000 : 0;
    const autoThrottle = fallbackRate > FALLBACK_RATE_THROTTLE || errorRate > ERROR_RATE_THROTTLE;
    return {
        tenantId: window.tenantId,
        workspaceId: window.workspaceId,
        windowStartedAt: new Date(window.windowStartedAtMs).toISOString(),
        windowEndsAt: new Date(window.windowStartedAtMs + windowMs()).toISOString(),
        actionSuccessRate: asNumber(actionSuccessRate),
        fallbackRate: asNumber(fallbackRate),
        errorRate: asNumber(errorRate),
        meanCycleTimeSeconds: asNumber(meanCycleTimeSeconds),
        totals: {
            actions,
            successfulActions: successful,
            fallbackActions: fallback,
            errors,
            cycles,
            spend: asNumber(window.spendTotal)
        },
        targets: {
            actionSuccessMin: ACTION_SUCCESS_MIN,
            fallbackRateMax: FALLBACK_RATE_MAX,
            meanCycleTimeMaxSeconds: MEAN_CYCLE_TIME_MAX_SECONDS,
            fallbackRateThrottle: FALLBACK_RATE_THROTTLE,
            errorRateThrottle: ERROR_RATE_THROTTLE
        },
        status: {
            actionSuccess: actionSuccessRate >= ACTION_SUCCESS_MIN ? 'pass' : 'fail',
            fallbackRate: fallbackRate < FALLBACK_RATE_MAX ? 'pass' : 'fail',
            meanCycleTime: meanCycleTimeSeconds < MEAN_CYCLE_TIME_MAX_SECONDS ? 'pass' : 'fail',
            autoThrottle: autoThrottle ? 'active' : 'inactive'
        }
    };
}
function updateThrottleState(window) {
    const snapshot = computeSlo(window);
    const pause = snapshot.status.autoThrottle === 'active';
    const reason = pause ? `Auto-throttle active (fallback_rate=${snapshot.fallbackRate.toFixed(3)}, error_rate=${snapshot.errorRate.toFixed(3)})` : 'SLOs within throttle thresholds';
    const key = scopeKey(window);
    const next = {
        tenantId: window.tenantId,
        workspaceId: window.workspaceId,
        pauseNonCriticalAgents: pause,
        reason,
        fallbackRate: snapshot.fallbackRate,
        errorRate: snapshot.errorRate,
        evaluatedAt: nowIso()
    };
    const previous = throttleStateByScope.get(key);
    throttleStateByScope.set(key, next);
    if (!previous || previous.pauseNonCriticalAgents !== next.pauseNonCriticalAgents) {
        emitStructured('auto_throttle_state_changed', {
            tenant_id: next.tenantId,
            workspace_id: next.workspaceId,
            pause_non_critical_agents: next.pauseNonCriticalAgents,
            reason: next.reason,
            fallback_rate: next.fallbackRate,
            error_rate: next.errorRate
        });
    }
    return next;
}
function ensureInstruments() {
    if (instrumentRegistry) {
        return instrumentRegistry;
    }
    const actionCounter = meter.createCounter('actions_executed', {
        description: 'Total autonomous external actions attempted'
    });
    const actionSuccessCounter = meter.createCounter('actions_successful', {
        description: 'Total successful autonomous actions'
    });
    const actionFailureCounter = meter.createCounter('actions_failed', {
        description: 'Total failed autonomous actions'
    });
    const fallbackCounter = meter.createCounter('fallback_count', {
        description: 'Total fallback-mode autonomous actions'
    });
    const errorCounter = meter.createCounter('error_count', {
        description: 'Total autonomous action errors'
    });
    const queueQueuedCounter = meter.createCounter('queue_jobs_queued_total', {
        description: 'Total jobs queued for external actions'
    });
    const queueCompletedCounter = meter.createCounter('queue_jobs_completed_total', {
        description: 'Total jobs completed in the reliability queue'
    });
    const queueFailedCounter = meter.createCounter('queue_jobs_failed_total', {
        description: 'Total jobs failed in the reliability queue'
    });
    const queueStalledCounter = meter.createCounter('queue_jobs_stalled_total', {
        description: 'Total jobs stalled in the reliability queue'
    });
    const knowledgeGraphWriteCounter = meter.createCounter('knowledge_graph_writes_total', {
        description: 'Total knowledge graph write operations'
    });
    const knowledgeGraphWriteErrorCounter = meter.createCounter('knowledge_graph_write_errors_total', {
        description: 'Total failed knowledge graph write operations'
    });
    const cycleDurationHistogram = meter.createHistogram('cycle_duration', {
        description: 'Enterprise cycle duration in seconds',
        unit: 's'
    });
    const actionDurationHistogram = meter.createHistogram('action_duration', {
        description: 'External action duration in seconds',
        unit: 's'
    });
    const costSpendHistogram = meter.createHistogram('cost_spend', {
        description: 'Cost spend reported by autonomous cycles/actions',
        unit: 'currency'
    });
    instrumentRegistry = {
        actionCounter,
        actionSuccessCounter,
        actionFailureCounter,
        fallbackCounter,
        errorCounter,
        queueQueuedCounter,
        queueCompletedCounter,
        queueFailedCounter,
        queueStalledCounter,
        knowledgeGraphWriteCounter,
        knowledgeGraphWriteErrorCounter,
        cycleDurationHistogram,
        actionDurationHistogram,
        costSpendHistogram
    };
    if (!gaugesRegistered) {
        const actionSuccessRateGauge = meter.createObservableGauge('action_success_rate', {
            description: 'Successful actions / total actions in active window'
        });
        const fallbackRateGauge = meter.createObservableGauge('fallback_rate', {
            description: 'Fallback actions / total actions in active window'
        });
        const errorRateGauge = meter.createObservableGauge('error_rate', {
            description: 'Failed actions / total actions in active window'
        });
        const meanCycleTimeGauge = meter.createObservableGauge('mean_cycle_time_seconds', {
            description: 'Average cycle time in seconds in active window',
            unit: 's'
        });
        meter.addBatchObservableCallback((observableResult)=>{
            for (const window of scopeWindows.values()){
                const snapshot = computeSlo(window);
                const attrs = toTelemetryAttributes({
                    tenantId: window.tenantId,
                    workspaceId: window.workspaceId
                });
                observableResult.observe(actionSuccessRateGauge, snapshot.actionSuccessRate, attrs);
                observableResult.observe(fallbackRateGauge, snapshot.fallbackRate, attrs);
                observableResult.observe(errorRateGauge, snapshot.errorRate, attrs);
                observableResult.observe(meanCycleTimeGauge, snapshot.meanCycleTimeSeconds, attrs);
            }
        }, [
            actionSuccessRateGauge,
            fallbackRateGauge,
            errorRateGauge,
            meanCycleTimeGauge
        ]);
        gaugesRegistered = true;
    }
    return instrumentRegistry;
}
async function initializeObservability(options) {
    ensureInstruments();
    if (sdk || sdkInitPromise) {
        if (sdkInitPromise) {
            await sdkInitPromise;
        }
        return;
    }
    if (!telemetryEnabled()) {
        return;
    }
    const serviceName = options?.serviceName ?? 'ai-office-os-autonomy-runtime';
    const serviceVersion = options?.serviceVersion ?? '0.1.0';
    sdkInitPromise = (async ()=>{
        const otlpEndpoint = process.env.OTEL_EXPORTER_OTLP_ENDPOINT;
        const traceExporter = otlpEndpoint ? new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f40$opentelemetry$2b$exporter$2d$trace$2d$otlp$2d$http$40$0$2e$53$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0$2f$node_modules$2f40$opentelemetry$2f$exporter$2d$trace$2d$otlp$2d$http$2f$build$2f$esm$2f$platform$2f$node$2f$OTLPTraceExporter$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["OTLPTraceExporter"]({
            url: endpointUrl(otlpEndpoint, 'v1/traces')
        }) : new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f40$opentelemetry$2b$sdk$2d$trace$2d$base$40$1$2e$26$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0$2f$node_modules$2f40$opentelemetry$2f$sdk$2d$trace$2d$base$2f$build$2f$esm$2f$export$2f$ConsoleSpanExporter$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["ConsoleSpanExporter"]();
        const metricExporter = otlpEndpoint ? new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f40$opentelemetry$2b$exporter$2d$metrics$2d$otlp$2d$http$40$0$2e$53$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0$2f$node_modules$2f40$opentelemetry$2f$exporter$2d$metrics$2d$otlp$2d$http$2f$build$2f$esm$2f$platform$2f$node$2f$OTLPMetricExporter$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["OTLPMetricExporter"]({
            url: endpointUrl(otlpEndpoint, 'v1/metrics')
        }) : new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f40$opentelemetry$2b$sdk$2d$metrics$40$1$2e$26$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0$2f$node_modules$2f40$opentelemetry$2f$sdk$2d$metrics$2f$build$2f$esm$2f$export$2f$ConsoleMetricExporter$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["ConsoleMetricExporter"]();
        const metricReader = new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f40$opentelemetry$2b$sdk$2d$metrics$40$1$2e$26$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0$2f$node_modules$2f40$opentelemetry$2f$sdk$2d$metrics$2f$build$2f$esm$2f$export$2f$PeriodicExportingMetricReader$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["PeriodicExportingMetricReader"]({
            exporter: metricExporter,
            exportIntervalMillis: Math.max(10_000, Number(process.env.OTEL_EXPORT_INTERVAL_MS ?? 30_000))
        });
        sdk = new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f40$opentelemetry$2b$sdk$2d$node$40$0$2e$53$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0$2f$node_modules$2f40$opentelemetry$2f$sdk$2d$node$2f$build$2f$src$2f$index$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NodeSDK"]({
            resource: new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f40$opentelemetry$2b$resources$40$1$2e$26$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0$2f$node_modules$2f40$opentelemetry$2f$resources$2f$build$2f$esm$2f$Resource$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["Resource"]({
                [__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f40$opentelemetry$2b$semantic$2d$conventions$40$1$2e$27$2e$0$2f$node_modules$2f40$opentelemetry$2f$semantic$2d$conventions$2f$build$2f$esm$2f$resource$2f$SemanticResourceAttributes$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["SemanticResourceAttributes"].SERVICE_NAME]: serviceName,
                [__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f40$opentelemetry$2b$semantic$2d$conventions$40$1$2e$27$2e$0$2f$node_modules$2f40$opentelemetry$2f$semantic$2d$conventions$2f$build$2f$esm$2f$resource$2f$SemanticResourceAttributes$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["SemanticResourceAttributes"].SERVICE_VERSION]: serviceVersion,
                [__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f40$opentelemetry$2b$semantic$2d$conventions$40$1$2e$27$2e$0$2f$node_modules$2f40$opentelemetry$2f$semantic$2d$conventions$2f$build$2f$esm$2f$resource$2f$SemanticResourceAttributes$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["SemanticResourceAttributes"].DEPLOYMENT_ENVIRONMENT]: ("TURBOPACK compile-time value", "development") ?? 'development'
            }),
            traceExporter,
            metricReader
        });
        await sdk.start();
        emitStructured('otel_sdk_started', {
            service_name: serviceName,
            exporter: otlpEndpoint ? 'otlp' : 'console'
        });
    })().catch((error)=>{
        const message = error instanceof Error ? error.message : String(error);
        emitStructured('otel_sdk_start_failed', {
            error: message
        });
        sdk = undefined;
    }).finally(()=>{
        sdkInitPromise = undefined;
    });
    await sdkInitPromise;
}
async function shutdownObservability() {
    if (!sdk) {
        return;
    }
    const activeSdk = sdk;
    sdk = undefined;
    await activeSdk.shutdown();
}
async function withTelemetrySpan(name, scope, operation) {
    ensureInstruments();
    return tracer.startActiveSpan(name, {
        attributes: toTelemetryAttributes(scope)
    }, async (span)=>{
        try {
            const result = await operation(span);
            span.setStatus({
                code: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f40$opentelemetry$2b$api$40$1$2e$9$2e$0$2f$node_modules$2f40$opentelemetry$2f$api$2f$build$2f$esm$2f$trace$2f$status$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["SpanStatusCode"].OK
            });
            return result;
        } catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            span.recordException(error instanceof Error ? error : new Error(message));
            span.setStatus({
                code: __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f40$opentelemetry$2b$api$40$1$2e$9$2e$0$2f$node_modules$2f40$opentelemetry$2f$api$2f$build$2f$esm$2f$trace$2f$status$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["SpanStatusCode"].ERROR,
                message
            });
            throw error;
        } finally{
            span.end();
        }
    });
}
function startTelemetrySpan(name, scope) {
    ensureInstruments();
    return tracer.startSpan(name, {
        attributes: toTelemetryAttributes(scope)
    });
}
function recordActionExecution(input) {
    const instruments = ensureInstruments();
    const attrs = toTelemetryAttributes(input);
    instruments.actionCounter.add(1, attrs);
    if (input.success) {
        instruments.actionSuccessCounter.add(1, attrs);
    } else {
        instruments.actionFailureCounter.add(1, attrs);
        instruments.errorCounter.add(1, attrs);
    }
    if (input.executionMode === 'fallback') {
        instruments.fallbackCounter.add(1, attrs);
    }
    if (input.durationMs && input.durationMs > 0) {
        instruments.actionDurationHistogram.record(input.durationMs / 1_000, attrs);
    }
    if (input.costSpend && input.costSpend > 0) {
        instruments.costSpendHistogram.record(input.costSpend, attrs);
    }
    const window = ensureScopeWindow(input);
    window.actions += 1;
    if (input.success) {
        window.successfulActions += 1;
    }
    if (input.executionMode === 'fallback') {
        window.fallbackActions += 1;
    }
    if (!input.success || input.error) {
        window.errors += 1;
    }
    updateThrottleState(window);
}
function recordCycleExecution(input) {
    const instruments = ensureInstruments();
    const attrs = toTelemetryAttributes(input);
    instruments.cycleDurationHistogram.record(input.durationMs / 1_000, attrs);
    instruments.costSpendHistogram.record(Math.max(input.costSpend, 0), attrs);
    const window = ensureScopeWindow(input);
    window.cycles += 1;
    window.cycleDurationMsTotal += Math.max(input.durationMs, 0);
    window.spendTotal += Math.max(input.costSpend, 0);
    window.errors += Math.max(input.errors ?? 0, 0);
    updateThrottleState(window);
}
function recordQueueMetric(input) {
    const instruments = ensureInstruments();
    const attrs = {
        ...toTelemetryAttributes(input),
        queue_name: input.queueName
    };
    if (typeof input.attemptsMade === 'number') {
        attrs.attempts_made = input.attemptsMade;
    }
    if (input.event === 'queued') {
        instruments.queueQueuedCounter.add(1, attrs);
    } else if (input.event === 'completed') {
        instruments.queueCompletedCounter.add(1, attrs);
    } else if (input.event === 'failed') {
        instruments.queueFailedCounter.add(1, attrs);
    } else {
        instruments.queueStalledCounter.add(1, attrs);
    }
    if (input.durationMs && input.durationMs > 0) {
        instruments.actionDurationHistogram.record(input.durationMs / 1_000, attrs);
    }
}
function recordKnowledgeGraphWrite(input) {
    const instruments = ensureInstruments();
    const attrs = toTelemetryAttributes({
        tenantId: input.tenantId,
        workspaceId: input.workspaceId,
        agentId: input.agentId,
        objectiveId: input.objectiveId,
        actionType: input.actionType,
        executionMode: 'real'
    });
    instruments.knowledgeGraphWriteCounter.add(1, attrs);
    if (!input.success || input.error) {
        instruments.knowledgeGraphWriteErrorCounter.add(1, attrs);
        instruments.errorCounter.add(1, attrs);
    }
}
function getSloSnapshot(scope) {
    const window = ensureScopeWindow(scope);
    return computeSlo(window);
}
function listSloSnapshots(scope) {
    const snapshots = [];
    for (const window of scopeWindows.values()){
        if (scope?.tenantId && window.tenantId !== scope.tenantId) {
            continue;
        }
        if (scope?.workspaceId && window.workspaceId !== scope.workspaceId) {
            continue;
        }
        snapshots.push(computeSlo(window));
    }
    return snapshots;
}
function getAutonomyThrottleState(scope) {
    const key = scopeKey(scope);
    const existing = throttleStateByScope.get(key);
    if (existing) {
        return existing;
    }
    const window = ensureScopeWindow(scope);
    return updateThrottleState(window);
}
function shouldPauseNonCriticalAgent(input) {
    const throttle = getAutonomyThrottleState({
        tenantId: input.tenantId,
        workspaceId: input.workspaceId
    });
    if (!throttle.pauseNonCriticalAgents || input.isCriticalAgent) {
        return {
            paused: false,
            reason: 'Auto-throttle inactive for this agent',
            throttle
        };
    }
    return {
        paused: true,
        reason: `Non-critical agent paused by observability guard (${throttle.reason})`,
        throttle
    };
}
function resetObservabilityForTests() {
    scopeWindows.clear();
    throttleStateByScope.clear();
}
}),
"[project]/packages/observability-plane/src/index.ts [app-route] (ecmascript) <locals>", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([]);
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$observability$2d$plane$2f$src$2f$observability$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/observability-plane/src/observability.ts [app-route] (ecmascript)");
;
}),
"[project]/packages/job-queue/src/bullmq-client.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "enqueueExternalActionJob",
    ()=>enqueueExternalActionJob,
    "executeExternalActionJob",
    ()=>executeExternalActionJob,
    "getTenantQueueMonitoring",
    ()=>getTenantQueueMonitoring,
    "registerExternalActionProcessor",
    ()=>registerExternalActionProcessor,
    "shutdownJobQueue",
    ()=>shutdownJobQueue
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$bullmq$40$5$2e$70$2e$1$2f$node_modules$2f$bullmq$2f$dist$2f$esm$2f$index$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/bullmq@5.70.1/node_modules/bullmq/dist/esm/index.js [app-route] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$bullmq$40$5$2e$70$2e$1$2f$node_modules$2f$bullmq$2f$dist$2f$esm$2f$classes$2f$queue$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/bullmq@5.70.1/node_modules/bullmq/dist/esm/classes/queue.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$bullmq$40$5$2e$70$2e$1$2f$node_modules$2f$bullmq$2f$dist$2f$esm$2f$classes$2f$queue$2d$events$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/bullmq@5.70.1/node_modules/bullmq/dist/esm/classes/queue-events.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$bullmq$40$5$2e$70$2e$1$2f$node_modules$2f$bullmq$2f$dist$2f$esm$2f$classes$2f$worker$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/bullmq@5.70.1/node_modules/bullmq/dist/esm/classes/worker.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$ioredis$40$5$2e$9$2e$3$2f$node_modules$2f$ioredis$2f$built$2f$index$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/ioredis@5.9.3/node_modules/ioredis/built/index.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$job$2d$queue$2f$src$2f$retry$2d$policies$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/job-queue/src/retry-policies.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$observability$2d$plane$2f$src$2f$index$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/packages/observability-plane/src/index.ts [app-route] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$observability$2d$plane$2f$src$2f$observability$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/observability-plane/src/observability.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$job$2d$queue$2f$src$2f$job$2d$types$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/job-queue/src/job-types.ts [app-route] (ecmascript)");
;
;
;
;
;
const runtimes = new Map();
const counters = new Map();
const processors = new Map();
let redisConnection;
function queueKey(scope) {
    return `${scope.tenantId}:${scope.workspaceId}`;
}
function nowIso() {
    return new Date().toISOString();
}
function strictRuntime() {
    return ("TURBOPACK compile-time value", "development") === 'production' || process.env.AI_OFFICE_ENFORCE_REAL_MODE === 'true';
}
function resolveRedisConnection() {
    if (redisConnection) {
        return redisConnection;
    }
    const redisUrl = process.env.REDIS_URL;
    if (!redisUrl) {
        throw new Error('REDIS_URL is required for job queue mode');
    }
    redisConnection = new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$ioredis$40$5$2e$9$2e$3$2f$node_modules$2f$ioredis$2f$built$2f$index$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["default"](redisUrl, {
        maxRetriesPerRequest: null,
        enableReadyCheck: true
    });
    return redisConnection;
}
function withCounters(scope) {
    const key = queueKey(scope);
    const existing = counters.get(key);
    if (existing) {
        return existing;
    }
    const fresh = {
        completed: 0,
        failed: 0,
        stalled: 0
    };
    counters.set(key, fresh);
    return fresh;
}
async function pushToDeadLetterQueue(input) {
    const payload = {
        original: input.job.data,
        failedAt: nowIso(),
        attemptsMade: input.job.attemptsMade,
        error: input.error,
        stacktrace: input.job.stacktrace ?? []
    };
    await input.runtime.dlq.add('dead-letter', payload, {
        removeOnComplete: {
            age: 30 * 24 * 60 * 60,
            count: 5_000
        },
        removeOnFail: {
            age: 30 * 24 * 60 * 60,
            count: 5_000
        }
    });
}
async function createRuntime(scope) {
    await (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$observability$2d$plane$2f$src$2f$observability$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["initializeObservability"])({
        serviceName: 'job-queue'
    });
    const key = queueKey(scope);
    const existing = runtimes.get(key);
    if (existing) {
        return existing;
    }
    const connection = resolveRedisConnection();
    const queueName = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$job$2d$queue$2f$src$2f$job$2d$types$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["tenantQueueName"])(scope);
    const dlqName = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$job$2d$queue$2f$src$2f$job$2d$types$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["tenantDlqName"])(scope);
    const queue = new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$bullmq$40$5$2e$70$2e$1$2f$node_modules$2f$bullmq$2f$dist$2f$esm$2f$classes$2f$queue$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["Queue"](queueName, {
        connection
    });
    const dlq = new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$bullmq$40$5$2e$70$2e$1$2f$node_modules$2f$bullmq$2f$dist$2f$esm$2f$classes$2f$queue$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["Queue"](dlqName, {
        connection
    });
    const queueEvents = new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$bullmq$40$5$2e$70$2e$1$2f$node_modules$2f$bullmq$2f$dist$2f$esm$2f$classes$2f$queue$2d$events$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["QueueEvents"](queueName, {
        connection
    });
    const worker = new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$bullmq$40$5$2e$70$2e$1$2f$node_modules$2f$bullmq$2f$dist$2f$esm$2f$classes$2f$worker$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["Worker"](queueName, async (job)=>{
        const processor = processors.get(job.name);
        if (!processor) {
            throw new Error(`No processor registered for job type ${job.name}`);
        }
        return (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$observability$2d$plane$2f$src$2f$observability$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["withTelemetrySpan"])('job_queue.process_job', {
            tenantId: job.data.tenantId,
            workspaceId: job.data.workspaceId,
            agentId: job.data.agentId ?? job.data.engineId,
            goalId: job.data.goalId,
            objectiveId: job.data.objectiveId,
            actionType: job.data.actionType,
            toolkitSlug: job.data.toolkitSlug,
            executionMode: job.data.executionMode
        }, async ()=>processor(job.data, {
                queueName,
                jobId: job.id ?? 'unknown-job-id',
                attemptsMade: job.attemptsMade + 1
            }));
    }, {
        connection,
        concurrency: Math.max(1, Number(process.env.JOB_QUEUE_CONCURRENCY ?? 20)),
        maxStalledCount: 2
    });
    const state = withCounters(scope);
    worker.on('completed', ()=>{
        state.completed += 1;
        state.lastCompletedAt = nowIso();
    });
    worker.on('completed', (job)=>{
        if (!job?.data) {
            return;
        }
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$observability$2d$plane$2f$src$2f$observability$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["recordQueueMetric"])({
            tenantId: job.data.tenantId,
            workspaceId: job.data.workspaceId,
            agentId: job.data.agentId ?? job.data.engineId,
            goalId: job.data.goalId,
            objectiveId: job.data.objectiveId,
            actionType: job.data.actionType,
            toolkitSlug: job.data.toolkitSlug,
            executionMode: job.data.executionMode,
            event: 'completed',
            queueName
        });
    });
    worker.on('stalled', (jobId)=>{
        state.stalled += 1;
        const runtime = runtimes.get(key);
        if (!runtime) {
            return;
        }
        void runtime.queue.getJob(jobId).then((job)=>{
            if (!job?.data) {
                return;
            }
            (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$observability$2d$plane$2f$src$2f$observability$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["recordQueueMetric"])({
                tenantId: job.data.tenantId,
                workspaceId: job.data.workspaceId,
                agentId: job.data.agentId ?? job.data.engineId,
                goalId: job.data.goalId,
                objectiveId: job.data.objectiveId,
                actionType: job.data.actionType,
                toolkitSlug: job.data.toolkitSlug,
                executionMode: job.data.executionMode,
                event: 'stalled',
                queueName
            });
        }).catch(()=>{
        // ignore stalled lookup failures
        });
    });
    worker.on('failed', async (job, error)=>{
        if (!job) {
            return;
        }
        state.failed += 1;
        state.lastFailedAt = nowIso();
        state.lastError = error.message;
        const attemptsConfigured = Number(job.opts.attempts ?? (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$job$2d$queue$2f$src$2f$retry$2d$policies$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["resolveRetryPolicy"])('normal').attempts);
        if (job.attemptsMade >= attemptsConfigured) {
            await pushToDeadLetterQueue({
                runtime: runtimes.get(key),
                job,
                error: error.message
            }).catch(()=>{
            // ignore dead-letter write errors to avoid recursive failures
            });
        }
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$observability$2d$plane$2f$src$2f$observability$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["recordQueueMetric"])({
            tenantId: job.data.tenantId,
            workspaceId: job.data.workspaceId,
            agentId: job.data.agentId ?? job.data.engineId,
            goalId: job.data.goalId,
            objectiveId: job.data.objectiveId,
            actionType: job.data.actionType,
            toolkitSlug: job.data.toolkitSlug,
            executionMode: job.data.executionMode,
            event: 'failed',
            queueName,
            attemptsMade: job.attemptsMade,
            error: error.message
        });
    });
    const runtime = {
        queue,
        dlq,
        queueEvents,
        worker
    };
    runtimes.set(key, runtime);
    return runtime;
}
function registerExternalActionProcessor(type, processor) {
    processors.set(type, processor);
}
async function enqueueExternalActionJob(input) {
    const scope = {
        tenantId: input.payload.tenantId,
        workspaceId: input.payload.workspaceId
    };
    const runtime = await createRuntime(scope);
    const priority = input.options?.priority ?? input.payload.priority;
    const job = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$observability$2d$plane$2f$src$2f$observability$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["withTelemetrySpan"])('job_queue.enqueue', {
        tenantId: input.payload.tenantId,
        workspaceId: input.payload.workspaceId,
        agentId: input.payload.agentId ?? input.payload.engineId,
        goalId: input.payload.goalId,
        objectiveId: input.payload.objectiveId,
        actionType: input.payload.actionType,
        toolkitSlug: input.payload.toolkitSlug,
        executionMode: input.payload.executionMode
    }, async ()=>runtime.queue.add(input.payload.jobType, input.payload, {
            ...(0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$job$2d$queue$2f$src$2f$retry$2d$policies$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["buildJobOptions"])({
                priority,
                repeatEveryMs: input.options?.repeatEveryMs,
                timeoutMs: input.options?.timeoutMs
            }),
            jobId: input.payload.traceId
        }));
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$observability$2d$plane$2f$src$2f$observability$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["recordQueueMetric"])({
        tenantId: input.payload.tenantId,
        workspaceId: input.payload.workspaceId,
        agentId: input.payload.agentId ?? input.payload.engineId,
        goalId: input.payload.goalId,
        objectiveId: input.payload.objectiveId,
        actionType: input.payload.actionType,
        toolkitSlug: input.payload.toolkitSlug,
        executionMode: input.payload.executionMode,
        event: 'queued',
        queueName: runtime.queue.name
    });
    return job.id ?? input.payload.traceId;
}
async function executeExternalActionJob(input) {
    if (!strictRuntime()) {
        const processor = processors.get(input.payload.jobType);
        if (!processor) {
            throw new Error(`No processor registered for job type ${input.payload.jobType}`);
        }
        return processor(input.payload, {
            queueName: 'inline-test-execution',
            jobId: input.payload.traceId,
            attemptsMade: 1
        });
    }
    const scope = {
        tenantId: input.payload.tenantId,
        workspaceId: input.payload.workspaceId
    };
    const runtime = await createRuntime(scope);
    const priority = input.options?.priority ?? input.payload.priority;
    const job = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$observability$2d$plane$2f$src$2f$observability$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["withTelemetrySpan"])('job_queue.execute', {
        tenantId: input.payload.tenantId,
        workspaceId: input.payload.workspaceId,
        agentId: input.payload.agentId ?? input.payload.engineId,
        goalId: input.payload.goalId,
        objectiveId: input.payload.objectiveId,
        actionType: input.payload.actionType,
        toolkitSlug: input.payload.toolkitSlug,
        executionMode: input.payload.executionMode
    }, async ()=>runtime.queue.add(input.payload.jobType, input.payload, {
            ...(0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$job$2d$queue$2f$src$2f$retry$2d$policies$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["buildJobOptions"])({
                priority,
                repeatEveryMs: input.options?.repeatEveryMs,
                timeoutMs: input.options?.timeoutMs
            }),
            jobId: input.payload.traceId
        }));
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$observability$2d$plane$2f$src$2f$observability$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["recordQueueMetric"])({
        tenantId: input.payload.tenantId,
        workspaceId: input.payload.workspaceId,
        agentId: input.payload.agentId ?? input.payload.engineId,
        goalId: input.payload.goalId,
        objectiveId: input.payload.objectiveId,
        actionType: input.payload.actionType,
        toolkitSlug: input.payload.toolkitSlug,
        executionMode: input.payload.executionMode,
        event: 'queued',
        queueName: runtime.queue.name
    });
    const timeoutMs = input.options?.timeoutMs ?? (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$job$2d$queue$2f$src$2f$retry$2d$policies$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["resolveRetryPolicy"])(priority).timeoutMs;
    const result = await job.waitUntilFinished(runtime.queueEvents, timeoutMs);
    return result;
}
async function getTenantQueueMonitoring(scope) {
    const key = queueKey(scope);
    const queueName = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$job$2d$queue$2f$src$2f$job$2d$types$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["tenantQueueName"])(scope);
    const dlqName = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$job$2d$queue$2f$src$2f$job$2d$types$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["tenantDlqName"])(scope);
    const state = counters.get(key) ?? {
        completed: 0,
        failed: 0,
        stalled: 0
    };
    if (!strictRuntime()) {
        return {
            tenantId: scope.tenantId,
            workspaceId: scope.workspaceId,
            queueName,
            dlqName,
            completed: state.completed,
            failed: state.failed,
            stalled: state.stalled,
            active: 0,
            waiting: 0,
            delayed: 0,
            paused: 0,
            dlqWaiting: 0,
            lastError: state.lastError,
            lastCompletedAt: state.lastCompletedAt,
            lastFailedAt: state.lastFailedAt
        };
    }
    const runtime = await createRuntime(scope);
    const counts = await runtime.queue.getJobCounts('active', 'waiting', 'delayed', 'paused');
    const dlqCounts = await runtime.dlq.getJobCounts('waiting');
    return {
        tenantId: scope.tenantId,
        workspaceId: scope.workspaceId,
        queueName,
        dlqName,
        completed: state.completed,
        failed: state.failed,
        stalled: state.stalled,
        active: counts.active ?? 0,
        waiting: counts.waiting ?? 0,
        delayed: counts.delayed ?? 0,
        paused: counts.paused ?? 0,
        dlqWaiting: dlqCounts.waiting ?? 0,
        lastError: state.lastError,
        lastCompletedAt: state.lastCompletedAt,
        lastFailedAt: state.lastFailedAt
    };
}
async function shutdownJobQueue() {
    for (const runtime of runtimes.values()){
        await runtime.worker.close();
        await runtime.queue.close();
        await runtime.dlq.close();
        await runtime.queueEvents.close();
    }
    runtimes.clear();
    counters.clear();
    if (redisConnection) {
        await redisConnection.quit();
        redisConnection = undefined;
    }
}
}),
"[project]/packages/job-queue/src/index.ts [app-route] (ecmascript) <locals>", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([]);
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$job$2d$queue$2f$src$2f$job$2d$types$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/job-queue/src/job-types.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$job$2d$queue$2f$src$2f$retry$2d$policies$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/job-queue/src/retry-policies.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$job$2d$queue$2f$src$2f$bullmq$2d$client$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/job-queue/src/bullmq-client.ts [app-route] (ecmascript)");
;
;
;
}),
"[project]/services/autonomy-control-layer/human-oversight-console/src/service.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "blockEngine",
    ()=>blockEngine,
    "evaluateOversight",
    ()=>evaluateOversight,
    "getOversightState",
    ()=>getOversightState,
    "setApprovalCostThreshold",
    ()=>setApprovalCostThreshold,
    "setEmergencyStop",
    ()=>setEmergencyStop,
    "unblockEngine",
    ()=>unblockEngine
]);
const blockedEngines = new Set();
let emergencyStop = false;
let approvalCostThreshold = 20000;
function setEmergencyStop(enabled) {
    emergencyStop = enabled;
    return getOversightState();
}
function blockEngine(engineId) {
    blockedEngines.add(engineId);
    return getOversightState();
}
function unblockEngine(engineId) {
    blockedEngines.delete(engineId);
    return getOversightState();
}
function setApprovalCostThreshold(nextThreshold) {
    approvalCostThreshold = Math.max(0, nextThreshold);
    return getOversightState();
}
function evaluateOversight(request) {
    if (emergencyStop) {
        return {
            allowed: false,
            requiresHumanApproval: true,
            reason: 'Global emergency stop is active'
        };
    }
    if (blockedEngines.has(request.engineId)) {
        return {
            allowed: false,
            requiresHumanApproval: true,
            reason: `Engine ${request.engineId} is blocked by oversight`
        };
    }
    if (request.riskLevel === 'critical' || request.riskLevel === 'high') {
        return {
            allowed: false,
            requiresHumanApproval: true,
            reason: 'High-risk actions require manual approval'
        };
    }
    if (request.estimatedCost >= approvalCostThreshold) {
        return {
            allowed: false,
            requiresHumanApproval: true,
            reason: 'Cost threshold exceeded for autonomous execution'
        };
    }
    return {
        allowed: true,
        requiresHumanApproval: false,
        reason: 'Oversight gate passed'
    };
}
function getOversightState() {
    return {
        emergencyStop,
        blockedEngines: Array.from(blockedEngines),
        approvalCostThreshold
    };
}
}),
"[project]/services/governance-risk-engine/audit-risk-intelligence/src/immutable-archive.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "HashChainAuditArchive",
    ()=>HashChainAuditArchive,
    "S3WormArchiveWriter",
    ()=>S3WormArchiveWriter,
    "verifyImmutableChain",
    ()=>verifyImmutableChain
]);
var __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$crypto__$5b$external$5d$__$28$node$3a$crypto$2c$__cjs$29$__ = __turbopack_context__.i("[externals]/node:crypto [external] (node:crypto, cjs)");
;
function hash(value) {
    return (0, __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$crypto__$5b$external$5d$__$28$node$3a$crypto$2c$__cjs$29$__["createHash"])('sha256').update(value).digest('hex');
}
function keyForEvent(event) {
    const date = event.timestamp.slice(0, 10);
    return `${event.tenantId}/${event.workspaceId}/${date}/${event.id}.json`;
}
function verifyImmutableChain(records) {
    let previousHash = 'GENESIS';
    for (const record of records){
        const expected = hash(`${previousHash}:${record.payloadHash}:${record.eventId}`);
        if (record.chainHash !== expected) {
            return false;
        }
        previousHash = record.chainHash;
    }
    return true;
}
class HashChainAuditArchive {
    records = [];
    writer;
    retentionDays = 3650;
    constructor(writer){
        this.writer = writer;
    }
    configureWriter(writer, retentionDays = 3650) {
        this.writer = writer;
        this.retentionDays = retentionDays;
    }
    latestRecord(scope) {
        for(let index = this.records.length - 1; index >= 0; index -= 1){
            const record = this.records[index];
            if (record.tenantId === scope.tenantId && record.workspaceId === scope.workspaceId) {
                return record;
            }
        }
        return undefined;
    }
    async append(event) {
        const payload = JSON.stringify(event);
        const payloadHash = hash(payload);
        const previousScoped = this.latestRecord({
            tenantId: event.tenantId,
            workspaceId: event.workspaceId
        });
        const previousHash = previousScoped ? previousScoped.chainHash : 'GENESIS';
        const chainHash = hash(`${previousHash}:${payloadHash}:${event.id}`);
        const record = {
            id: `imm-${event.id}`,
            tenantId: event.tenantId,
            workspaceId: event.workspaceId,
            objectiveId: event.objectiveId,
            eventId: event.id,
            payloadHash,
            previousHash,
            chainHash,
            timestamp: event.timestamp,
            objectKey: keyForEvent(event)
        };
        this.records.push(record);
        if (this.writer) {
            const retainUntil = new Date(Date.now() + this.retentionDays * 24 * 60 * 60 * 1000);
            await this.writer.writeObject({
                key: record.objectKey,
                body: JSON.stringify({
                    event,
                    immutableRecord: record
                }),
                contentType: 'application/json',
                lockMode: 'COMPLIANCE',
                retainUntil,
                metadata: {
                    tenant_id: event.tenantId,
                    workspace_id: event.workspaceId,
                    objective_id: event.objectiveId,
                    chain_hash: record.chainHash
                }
            });
        }
        return record;
    }
    list(scope) {
        return this.records.filter((record)=>{
            if (!scope) {
                return true;
            }
            if (scope.tenantId && scope.tenantId !== record.tenantId) {
                return false;
            }
            if (scope.workspaceId && scope.workspaceId !== record.workspaceId) {
                return false;
            }
            return true;
        });
    }
    latestHash(scope) {
        const scoped = this.list(scope);
        if (scoped.length === 0) {
            return undefined;
        }
        return scoped[scoped.length - 1].chainHash;
    }
    verify(scope) {
        if (scope) {
            return verifyImmutableChain(this.list(scope));
        }
        const groups = new Map();
        for (const record of this.records){
            const key = `${record.tenantId}:${record.workspaceId}`;
            const existing = groups.get(key) ?? [];
            existing.push(record);
            groups.set(key, existing);
        }
        for (const records of groups.values()){
            if (!verifyImmutableChain(records)) {
                return false;
            }
        }
        return true;
    }
}
class S3WormArchiveWriter {
    client;
    bucket;
    constructor(client, bucket){
        this.client = client;
        this.bucket = bucket;
    }
    async writeObject(input) {
        await this.client.putObject({
            Bucket: this.bucket,
            Key: input.key,
            Body: input.body,
            ContentType: input.contentType,
            ObjectLockMode: input.lockMode,
            ObjectLockRetainUntilDate: input.retainUntil,
            Metadata: input.metadata
        });
    }
}
}),
"[project]/services/governance-risk-engine/audit-risk-intelligence/src/service.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "assessObjectiveRisk",
    ()=>assessObjectiveRisk,
    "configureImmutableAuditArchive",
    ()=>configureImmutableAuditArchive,
    "listAuditEvents",
    ()=>listAuditEvents,
    "listImmutableAuditRecords",
    ()=>listImmutableAuditRecords,
    "recordAuditEvent",
    ()=>recordAuditEvent,
    "setAuditPersistenceAdapter",
    ()=>setAuditPersistenceAdapter,
    "verifyImmutableAuditChain",
    ()=>verifyImmutableAuditChain
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$governance$2d$risk$2d$engine$2f$audit$2d$risk$2d$intelligence$2f$src$2f$immutable$2d$archive$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/services/governance-risk-engine/audit-risk-intelligence/src/immutable-archive.ts [app-route] (ecmascript)");
;
const auditEvents = [];
const immutableArchive = new __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$governance$2d$risk$2d$engine$2f$audit$2d$risk$2d$intelligence$2f$src$2f$immutable$2d$archive$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["HashChainAuditArchive"]();
let auditPersistenceAdapter;
const DEFAULT_SCOPE = {
    tenantId: 'public',
    workspaceId: 'default'
};
function strictRuntime() {
    return process.env.AI_OFFICE_ENFORCE_REAL_MODE === 'true';
}
function normalizeScope(scope) {
    if (strictRuntime() && (!scope?.tenantId || !scope?.workspaceId)) {
        throw new Error('Audit scope requires tenantId and workspaceId in production runtime');
    }
    return {
        tenantId: scope?.tenantId ?? DEFAULT_SCOPE.tenantId,
        workspaceId: scope?.workspaceId ?? DEFAULT_SCOPE.workspaceId,
        agentId: scope?.agentId ?? 'unassigned-agent'
    };
}
function scopeMatches(event, scope) {
    if (!scope) {
        return true;
    }
    if (scope.tenantId && event.tenantId !== scope.tenantId) {
        return false;
    }
    if (scope.workspaceId && event.workspaceId !== scope.workspaceId) {
        return false;
    }
    if (scope.agentId && event.agentId !== scope.agentId) {
        return false;
    }
    return true;
}
function nowIso() {
    return new Date().toISOString();
}
function setAuditPersistenceAdapter(adapter) {
    auditPersistenceAdapter = adapter;
}
function configureImmutableAuditArchive(writer, retentionDays = 3650) {
    immutableArchive.configureWriter(writer, retentionDays);
}
async function recordAuditEvent(input) {
    const scope = normalizeScope({
        tenantId: input.tenantId,
        workspaceId: input.workspaceId,
        agentId: input.agentId ?? input.engineId
    });
    const event = {
        id: `audit-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
        tenantId: scope.tenantId,
        workspaceId: scope.workspaceId,
        agentId: scope.agentId,
        objectiveId: input.objectiveId,
        engineId: input.engineId,
        action: input.action,
        status: input.status,
        riskImpact: input.riskImpact,
        timestamp: nowIso()
    };
    auditEvents.push(event);
    if (!auditPersistenceAdapter && strictRuntime()) {
        throw new Error('Audit persistence adapter is required in production runtime');
    }
    if (auditPersistenceAdapter) {
        await auditPersistenceAdapter.appendAuditEvent(event);
    }
    const immutableRecord = await immutableArchive.append(event);
    if (auditPersistenceAdapter) {
        await auditPersistenceAdapter.appendImmutableRecord(immutableRecord);
    }
    return event;
}
function listAuditEvents(objectiveId, scope) {
    return auditEvents.filter((event)=>{
        if (objectiveId && event.objectiveId !== objectiveId) {
            return false;
        }
        return scopeMatches(event, scope);
    });
}
function assessObjectiveRisk(objectiveId, scope) {
    const events = listAuditEvents(objectiveId, scope);
    const failurePenalty = events.filter((event)=>event.status === 'failure').length * 20;
    const warningPenalty = events.filter((event)=>event.status === 'warning').length * 8;
    const baseRisk = events.reduce((sum, event)=>sum + event.riskImpact, 0);
    const totalRisk = baseRisk + failurePenalty + warningPenalty;
    const normalizedScope = normalizeScope(scope);
    if (totalRisk >= 95) {
        return {
            objectiveId,
            tenantId: normalizedScope.tenantId,
            workspaceId: normalizedScope.workspaceId,
            totalRisk,
            status: 'critical',
            requiresEscalation: true
        };
    }
    if (totalRisk >= 50) {
        return {
            objectiveId,
            tenantId: normalizedScope.tenantId,
            workspaceId: normalizedScope.workspaceId,
            totalRisk,
            status: 'elevated',
            requiresEscalation: true
        };
    }
    return {
        objectiveId,
        tenantId: normalizedScope.tenantId,
        workspaceId: normalizedScope.workspaceId,
        totalRisk,
        status: 'acceptable',
        requiresEscalation: false
    };
}
function listImmutableAuditRecords(scope) {
    return immutableArchive.list(scope);
}
function verifyImmutableAuditChain(scope) {
    return immutableArchive.verify(scope);
}
}),
"[project]/services/intelligence-evolution-core/knowledge-graph/src/service.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "getObjectiveTimeline",
    ()=>getObjectiveTimeline,
    "getObjectiveTimelineScoped",
    ()=>getObjectiveTimelineScoped,
    "linkEntities",
    ()=>linkEntities,
    "listDecisionRecords",
    ()=>listDecisionRecords,
    "recordDecision",
    ()=>recordDecision,
    "recordOutcome",
    ()=>recordOutcome,
    "setKnowledgePersistenceAdapter",
    ()=>setKnowledgePersistenceAdapter
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$observability$2d$plane$2f$src$2f$index$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/packages/observability-plane/src/index.ts [app-route] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$observability$2d$plane$2f$src$2f$observability$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/observability-plane/src/observability.ts [app-route] (ecmascript)");
;
const decisions = new Map();
const outcomes = new Map();
const relations = [];
let knowledgePersistenceAdapter;
const DEFAULT_SCOPE = {
    tenantId: 'public',
    workspaceId: 'default'
};
function strictRuntime() {
    return process.env.AI_OFFICE_ENFORCE_REAL_MODE === 'true';
}
function normalizeScope(scope) {
    if (strictRuntime() && (!scope?.tenantId || !scope?.workspaceId)) {
        throw new Error('Knowledge graph scope requires tenantId and workspaceId in production runtime');
    }
    return {
        tenantId: scope?.tenantId ?? DEFAULT_SCOPE.tenantId,
        workspaceId: scope?.workspaceId ?? DEFAULT_SCOPE.workspaceId,
        agentId: scope?.agentId ?? 'unassigned-agent'
    };
}
function scopeMatches(record, scope) {
    if (!scope) {
        return true;
    }
    if (scope.tenantId && record.tenantId !== scope.tenantId) {
        return false;
    }
    if (scope.workspaceId && record.workspaceId !== scope.workspaceId) {
        return false;
    }
    if (scope.agentId && record.agentId !== scope.agentId) {
        return false;
    }
    return true;
}
function nowIso() {
    return new Date().toISOString();
}
function setKnowledgePersistenceAdapter(adapter) {
    knowledgePersistenceAdapter = adapter;
}
function recordDecision(input) {
    void (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$observability$2d$plane$2f$src$2f$observability$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["initializeObservability"])({
        serviceName: 'knowledge-graph'
    });
    const scope = normalizeScope({
        tenantId: input.tenantId,
        workspaceId: input.workspaceId,
        agentId: input.agentId ?? input.engineId
    });
    const span = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$observability$2d$plane$2f$src$2f$observability$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["startTelemetrySpan"])('knowledge_graph.record_decision', {
        tenantId: scope.tenantId,
        workspaceId: scope.workspaceId,
        agentId: scope.agentId,
        objectiveId: input.objectiveId,
        actionType: 'knowledge_graph_record_decision',
        executionMode: 'real'
    });
    try {
        const decision = {
            id: `${scope.tenantId}:${scope.workspaceId}:${input.engineId}:${Date.now()}:${Math.random().toString(16).slice(2, 8)}`,
            tenantId: scope.tenantId,
            workspaceId: scope.workspaceId,
            agentId: scope.agentId,
            objectiveId: input.objectiveId,
            engineId: input.engineId,
            summary: input.summary,
            estimatedCost: input.estimatedCost,
            timestamp: nowIso()
        };
        decisions.set(decision.id, decision);
        if (!knowledgePersistenceAdapter && strictRuntime()) {
            throw new Error('Knowledge persistence adapter is required in production runtime');
        }
        if (knowledgePersistenceAdapter) {
            void knowledgePersistenceAdapter.recordDecision(decision);
        }
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$observability$2d$plane$2f$src$2f$observability$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["recordKnowledgeGraphWrite"])({
            tenantId: scope.tenantId,
            workspaceId: scope.workspaceId,
            agentId: scope.agentId,
            objectiveId: input.objectiveId,
            actionType: 'record_decision',
            success: true
        });
        span.setStatus({
            code: 1
        });
        return decision;
    } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$observability$2d$plane$2f$src$2f$observability$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["recordKnowledgeGraphWrite"])({
            tenantId: scope.tenantId,
            workspaceId: scope.workspaceId,
            agentId: scope.agentId,
            objectiveId: input.objectiveId,
            actionType: 'record_decision',
            success: false,
            error: message
        });
        span.recordException(error instanceof Error ? error : new Error(message));
        span.setStatus({
            code: 2,
            message
        });
        throw error;
    } finally{
        span.end();
    }
}
function recordOutcome(input) {
    void (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$observability$2d$plane$2f$src$2f$observability$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["initializeObservability"])({
        serviceName: 'knowledge-graph'
    });
    const scope = normalizeScope({
        tenantId: input.tenantId,
        workspaceId: input.workspaceId,
        agentId: input.agentId
    });
    const span = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$observability$2d$plane$2f$src$2f$observability$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["startTelemetrySpan"])('knowledge_graph.record_outcome', {
        tenantId: scope.tenantId,
        workspaceId: scope.workspaceId,
        agentId: scope.agentId,
        objectiveId: input.objectiveId,
        actionType: 'knowledge_graph_record_outcome',
        executionMode: 'real'
    });
    try {
        const outcome = {
            decisionId: input.decisionId,
            objectiveId: input.objectiveId,
            success: input.success,
            kpiDelta: input.kpiDelta,
            note: input.note,
            tenantId: scope.tenantId,
            workspaceId: scope.workspaceId,
            agentId: scope.agentId,
            timestamp: nowIso()
        };
        const existing = outcomes.get(input.decisionId) ?? [];
        existing.push(outcome);
        outcomes.set(input.decisionId, existing);
        if (!knowledgePersistenceAdapter && strictRuntime()) {
            throw new Error('Knowledge persistence adapter is required in production runtime');
        }
        if (knowledgePersistenceAdapter) {
            void knowledgePersistenceAdapter.recordOutcome(outcome);
        }
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$observability$2d$plane$2f$src$2f$observability$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["recordKnowledgeGraphWrite"])({
            tenantId: scope.tenantId,
            workspaceId: scope.workspaceId,
            agentId: scope.agentId,
            objectiveId: input.objectiveId,
            actionType: 'record_outcome',
            success: true
        });
        span.setStatus({
            code: 1
        });
        return outcome;
    } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$observability$2d$plane$2f$src$2f$observability$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["recordKnowledgeGraphWrite"])({
            tenantId: scope.tenantId,
            workspaceId: scope.workspaceId,
            agentId: scope.agentId,
            objectiveId: input.objectiveId,
            actionType: 'record_outcome',
            success: false,
            error: message
        });
        span.recordException(error instanceof Error ? error : new Error(message));
        span.setStatus({
            code: 2,
            message
        });
        throw error;
    } finally{
        span.end();
    }
}
function linkEntities(from, to, relation, scope) {
    void (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$observability$2d$plane$2f$src$2f$observability$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["initializeObservability"])({
        serviceName: 'knowledge-graph'
    });
    const normalized = normalizeScope(scope);
    const span = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$observability$2d$plane$2f$src$2f$observability$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["startTelemetrySpan"])('knowledge_graph.link_entities', {
        tenantId: normalized.tenantId,
        workspaceId: normalized.workspaceId,
        agentId: normalized.agentId,
        actionType: 'knowledge_graph_link_entities',
        executionMode: 'real'
    });
    try {
        const link = {
            tenantId: normalized.tenantId,
            workspaceId: normalized.workspaceId,
            agentId: normalized.agentId,
            from,
            to,
            relation,
            timestamp: nowIso()
        };
        relations.push(link);
        if (!knowledgePersistenceAdapter && strictRuntime()) {
            throw new Error('Knowledge persistence adapter is required in production runtime');
        }
        if (knowledgePersistenceAdapter) {
            void knowledgePersistenceAdapter.recordRelation(link);
        }
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$observability$2d$plane$2f$src$2f$observability$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["recordKnowledgeGraphWrite"])({
            tenantId: normalized.tenantId,
            workspaceId: normalized.workspaceId,
            agentId: normalized.agentId,
            objectiveId: undefined,
            actionType: 'link_entities',
            success: true
        });
        span.setStatus({
            code: 1
        });
        return link;
    } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$observability$2d$plane$2f$src$2f$observability$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["recordKnowledgeGraphWrite"])({
            tenantId: normalized.tenantId,
            workspaceId: normalized.workspaceId,
            agentId: normalized.agentId,
            objectiveId: undefined,
            actionType: 'link_entities',
            success: false,
            error: message
        });
        span.recordException(error instanceof Error ? error : new Error(message));
        span.setStatus({
            code: 2,
            message
        });
        throw error;
    } finally{
        span.end();
    }
}
function getObjectiveTimeline(objectiveId) {
    return getObjectiveTimelineScoped(objectiveId);
}
function getObjectiveTimelineScoped(objectiveId, scope) {
    const objectiveDecisions = Array.from(decisions.values()).filter((decision)=>decision.objectiveId === objectiveId && scopeMatches(decision, scope));
    const objectiveOutcomes = objectiveDecisions.flatMap((decision)=>(outcomes.get(decision.id) ?? []).filter((outcome)=>scopeMatches(outcome, scope)));
    const relatedEntityIds = new Set(objectiveDecisions.map((decision)=>decision.id));
    const objectiveRelations = relations.filter((relation)=>(relatedEntityIds.has(relation.from) || relatedEntityIds.has(relation.to)) && scopeMatches(relation, scope));
    return {
        decisions: objectiveDecisions,
        outcomes: objectiveOutcomes,
        relations: objectiveRelations
    };
}
function listDecisionRecords(scope) {
    return Array.from(decisions.values()).filter((decision)=>scopeMatches(decision, scope));
}
}),
"[project]/packages/composio-integration/src/tool-loader.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "composioUserIdForTenant",
    ()=>composioUserIdForTenant,
    "executeToolForTenant",
    ()=>executeToolForTenant,
    "loadToolsForTenant",
    ()=>loadToolsForTenant
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$job$2d$queue$2f$src$2f$index$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/packages/job-queue/src/index.ts [app-route] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$job$2d$queue$2f$src$2f$bullmq$2d$client$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/job-queue/src/bullmq-client.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$observability$2d$plane$2f$src$2f$index$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/packages/observability-plane/src/index.ts [app-route] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$observability$2d$plane$2f$src$2f$observability$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/observability-plane/src/observability.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$operations$2d$finance$2d$engine$2f$saas$2d$billing$2d$core$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/services/operations-finance-engine/saas-billing-core/src/service.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$goal$2d$objective$2d$engine$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/services/autonomy-control-layer/goal-objective-engine/src/service.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$human$2d$oversight$2d$console$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/services/autonomy-control-layer/human-oversight-console/src/service.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$governance$2d$risk$2d$engine$2f$audit$2d$risk$2d$intelligence$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/services/governance-risk-engine/audit-risk-intelligence/src/service.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$intelligence$2d$evolution$2d$core$2f$knowledge$2d$graph$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/services/intelligence-evolution-core/knowledge-graph/src/service.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$composio$2d$integration$2f$src$2f$composio$2d$client$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/composio-integration/src/composio-client.ts [app-route] (ecmascript)");
;
;
;
;
;
;
;
;
let queueProcessorRegistered = false;
function composioUserIdForTenant(tenantId) {
    return `tenant_${tenantId}`;
}
function asToolArray(input) {
    if (Array.isArray(input)) {
        return input;
    }
    if (input && typeof input === 'object' && 'tools' in input) {
        const withTools = input;
        if (Array.isArray(withTools.tools)) {
            return withTools.tools;
        }
    }
    return [];
}
function extractToolName(tool) {
    if (!tool || typeof tool !== 'object') {
        return undefined;
    }
    const maybeObject = tool;
    return maybeObject.function?.name ?? maybeObject.name ?? maybeObject.slug;
}
async function loadToolsForTenant(request) {
    const composio = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$composio$2d$integration$2f$src$2f$composio$2d$client$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getComposioClient"])();
    const userId = composioUserIdForTenant(request.tenantId);
    const rawTools = await composio.tools.get(userId, {
        toolkits: request.toolkits
    });
    const tools = asToolArray(rawTools);
    const filteredTools = request.allowedTools && request.allowedTools.length > 0 ? tools.filter((tool)=>{
        const toolName = extractToolName(tool);
        return toolName ? request.allowedTools?.includes(toolName) : false;
    }) : tools;
    return {
        tenantId: request.tenantId,
        workspaceId: request.workspaceId,
        userId,
        toolkits: request.toolkits,
        tools: filteredTools,
        loadedAt: new Date().toISOString()
    };
}
function nowIso() {
    return new Date().toISOString();
}
function randomTraceId(prefix) {
    return `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
}
function readStringRecord(input, key) {
    const value = input[key];
    if (typeof value === 'string' && value.length > 0) {
        return value;
    }
    return undefined;
}
function resolvePriority(request) {
    if (request.priority) {
        return request.priority;
    }
    return 'high';
}
function resolveExecutionMode(request) {
    if (request.executionMode && request.executionMode !== 'real') {
        throw new Error('Fallback execution mode is disabled');
    }
    if (request.source && request.source !== 'external_action') {
        throw new Error('Persistent fallback execution source is disabled');
    }
    return 'real';
}
function resolveActionType(request) {
    return request.actionType ?? request.toolSlug;
}
function resolveObjectiveId(request) {
    return request.objectiveId ?? readStringRecord(request.arguments, 'objectiveId') ?? `${request.tenantId}:${request.workspaceId}:autonomy:${Date.now()}`;
}
function resolveEngineId(request) {
    return request.engineId ?? request.agentId ?? readStringRecord(request.arguments, 'engineId') ?? readStringRecord(request.arguments, 'agentId') ?? 'autonomy-runtime';
}
function resolveGoalId(request) {
    return request.goalId ?? readStringRecord(request.arguments, 'goalId') ?? readStringRecord(request.arguments, 'linkedGoalId');
}
function createQueuePayload(request) {
    return {
        tenantId: request.tenantId,
        workspaceId: request.workspaceId,
        jobType: 'composio.execute',
        traceId: request.traceId ?? randomTraceId('tool-exec'),
        actionType: resolveActionType(request),
        toolSlug: request.toolSlug,
        toolkitSlug: request.toolkitSlug,
        connectedAccountId: request.connectedAccountId,
        arguments: request.arguments,
        version: request.version,
        dangerouslySkipVersionCheck: request.dangerouslySkipVersionCheck,
        objectiveId: resolveObjectiveId(request),
        engineId: resolveEngineId(request),
        agentId: request.agentId,
        goalId: resolveGoalId(request),
        executionMode: resolveExecutionMode(request),
        source: 'external_action',
        priority: resolvePriority(request),
        requestedAt: nowIso()
    };
}
function observabilityScopeFromPayload(payload) {
    return {
        tenantId: payload.tenantId,
        workspaceId: payload.workspaceId,
        agentId: payload.agentId ?? payload.engineId,
        goalId: payload.goalId,
        objectiveId: payload.objectiveId,
        actionType: payload.actionType,
        toolkitSlug: payload.toolkitSlug,
        executionMode: payload.executionMode
    };
}
async function executeToolDirect(payload) {
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$observability$2d$plane$2f$src$2f$observability$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["withTelemetrySpan"])('composio.execute.provider_call', observabilityScopeFromPayload(payload), async ()=>{
        const composio = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$composio$2d$integration$2f$src$2f$composio$2d$client$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getComposioClient"])();
        const response = await composio.tools.execute(payload.toolSlug, {
            userId: composioUserIdForTenant(payload.tenantId),
            arguments: payload.arguments,
            connectedAccountId: payload.connectedAccountId,
            version: payload.version,
            dangerouslySkipVersionCheck: payload.dangerouslySkipVersionCheck ?? true
        });
        return {
            successful: response.successful,
            data: response.data,
            error: response.error ?? undefined,
            logId: response.logId
        };
    });
}
function ensureQueueProcessorRegistered() {
    if (queueProcessorRegistered) {
        return;
    }
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$job$2d$queue$2f$src$2f$bullmq$2d$client$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["registerExternalActionProcessor"])('composio.execute', async (payload, context)=>{
        const execution = await executeToolDirect(payload);
        if (!execution.successful) {
            throw new Error(execution.error ?? `Composio execution failed for ${payload.toolSlug} (${payload.actionType})`);
        }
        return {
            successful: true,
            data: execution.data,
            error: execution.error,
            logId: execution.logId,
            traceId: payload.traceId,
            attemptsMade: context.attemptsMade,
            queueName: context.queueName,
            queuedAt: payload.requestedAt,
            completedAt: nowIso(),
            executionMode: payload.executionMode
        };
    });
    queueProcessorRegistered = true;
}
async function escalateQueuedFailure(input) {
    const objectiveId = input.payload.objectiveId ?? resolveObjectiveId(input.request);
    const engineId = input.payload.engineId ?? resolveEngineId(input.request);
    const agentId = input.request.agentId ?? engineId;
    const goalId = input.payload.goalId;
    if (goalId) {
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$goal$2d$objective$2d$engine$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["markGoalAtRisk"])(goalId, {
            tenantId: input.request.tenantId,
            workspaceId: input.request.workspaceId,
            agentId
        });
    }
    const oversight = (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$human$2d$oversight$2d$console$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["evaluateOversight"])({
        engineId,
        objectiveId,
        action: `queued_${input.payload.actionType}`,
        estimatedCost: 0,
        riskLevel: 'high'
    });
    const decision = (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$intelligence$2d$evolution$2d$core$2f$knowledge$2d$graph$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["recordDecision"])({
        objectiveId,
        engineId,
        tenantId: input.request.tenantId,
        workspaceId: input.request.workspaceId,
        agentId,
        summary: `Queued external action failed: ${input.reason}; trace=${input.payload.traceId}; oversight=${oversight.reason}`,
        estimatedCost: 0
    });
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$intelligence$2d$evolution$2d$core$2f$knowledge$2d$graph$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["recordOutcome"])({
        decisionId: decision.id,
        objectiveId,
        tenantId: input.request.tenantId,
        workspaceId: input.request.workspaceId,
        agentId,
        success: false,
        kpiDelta: -2,
        note: 'queued_external_action_failure'
    });
    await (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$governance$2d$risk$2d$engine$2f$audit$2d$risk$2d$intelligence$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["recordAuditEvent"])({
        objectiveId,
        engineId,
        tenantId: input.request.tenantId,
        workspaceId: input.request.workspaceId,
        agentId,
        action: `queue_failure_${input.payload.actionType}`,
        status: 'failure',
        riskImpact: 28
    });
}
async function executeToolForTenant(request) {
    await (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$observability$2d$plane$2f$src$2f$observability$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["initializeObservability"])({
        serviceName: 'composio-integration'
    });
    ensureQueueProcessorRegistered();
    const payload = createQueuePayload(request);
    const startedAtMs = Date.now();
    const agentId = payload.agentId ?? payload.engineId ?? 'autonomy-runtime';
    const engineId = payload.engineId ?? payload.agentId ?? 'autonomy-runtime';
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$observability$2d$plane$2f$src$2f$observability$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["withTelemetrySpan"])('composio.execute.request', observabilityScopeFromPayload(payload), async ()=>{
        const billingGate = (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$operations$2d$finance$2d$engine$2f$saas$2d$billing$2d$core$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["enforceQuotaWithBudgetGovernor"])({
            tenantId: payload.tenantId,
            workspaceId: payload.workspaceId,
            agentId,
            engineId,
            metric: 'actions_executed',
            quantity: 1,
            source: `composio:${payload.toolSlug}`,
            note: `External action ${payload.actionType}`,
            objectiveId: payload.objectiveId,
            estimatedCost: 0,
            executionMode: payload.executionMode,
            commitBudgetOnAccept: false,
            meterToStripe: true
        });
        if (!billingGate.allowed) {
            await escalateQueuedFailure({
                request,
                payload,
                reason: `Billing gate blocked action: ${billingGate.reason}`
            });
            return {
                successful: false,
                data: {},
                error: `Billing gate blocked action: ${billingGate.reason}`
            };
        }
        try {
            const result = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$job$2d$queue$2f$src$2f$bullmq$2d$client$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["executeExternalActionJob"])({
                payload,
                options: {
                    priority: payload.priority
                }
            });
            (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$observability$2d$plane$2f$src$2f$observability$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["recordActionExecution"])({
                ...observabilityScopeFromPayload(payload),
                success: result.successful,
                durationMs: Date.now() - startedAtMs,
                error: result.error
            });
            if (!result.successful) {
                await escalateQueuedFailure({
                    request,
                    payload,
                    reason: result.error ?? 'Unknown queued execution failure'
                });
            }
            return {
                successful: result.successful,
                data: result.data,
                error: result.error,
                logId: result.logId
            };
        } catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$observability$2d$plane$2f$src$2f$observability$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["recordActionExecution"])({
                ...observabilityScopeFromPayload(payload),
                success: false,
                durationMs: Date.now() - startedAtMs,
                error: message
            });
            await escalateQueuedFailure({
                request,
                payload,
                reason: message
            });
            return {
                successful: false,
                data: {},
                error: message
            };
        }
    });
}
}),
"[project]/packages/composio-integration/src/connection-manager.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "checkTenantActionRateLimit",
    ()=>checkTenantActionRateLimit,
    "disconnectTenantConnection",
    ()=>disconnectTenantConnection,
    "exportTenantMcpServer",
    ()=>exportTenantMcpServer,
    "findActiveConnectionByToolkit",
    ()=>findActiveConnectionByToolkit,
    "getConnectionById",
    ()=>getConnectionById,
    "hasActiveConnectionForToolkit",
    ()=>hasActiveConnectionForToolkit,
    "initiateToolkitConnection",
    ()=>initiateToolkitConnection,
    "listActiveTenantConnections",
    ()=>listActiveTenantConnections,
    "listAvailableToolkits",
    ()=>listAvailableToolkits,
    "listTenantConnections",
    ()=>listTenantConnections,
    "resetTenantActionRateLimits",
    ()=>resetTenantActionRateLimits
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$composio$2d$integration$2f$src$2f$composio$2d$client$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/composio-integration/src/composio-client.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$composio$2d$integration$2f$src$2f$tool$2d$loader$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/composio-integration/src/tool-loader.ts [app-route] (ecmascript)");
;
;
const DEFAULT_RATE_LIMIT_WINDOW_MS = 60_000;
const actionRateState = new Map();
function normalizeStatus(status) {
    switch(status){
        case 'INITIALIZING':
        case 'INITIATED':
        case 'ACTIVE':
        case 'FAILED':
        case 'EXPIRED':
        case 'INACTIVE':
            return status;
        default:
            return 'INACTIVE';
    }
}
function toToolkitRecords(raw) {
    if (!raw || typeof raw !== 'object' || !('items' in raw)) {
        return [];
    }
    const items = raw.items ?? [];
    return items.filter((item)=>Boolean(item?.slug && item?.name)).map((item)=>({
            slug: item.slug ?? '',
            name: item.name ?? '',
            description: item.meta?.description,
            logoUrl: item.meta?.logo,
            categories: (item.meta?.categories ?? []).map((category)=>category.slug ?? category.name ?? '').filter((value)=>value.length > 0),
            authSchemes: [
                ...item.authSchemes ?? [],
                ...item.composioManagedAuthSchemes ?? []
            ],
            toolsCount: item.meta?.toolsCount ?? 0,
            triggersCount: item.meta?.triggersCount ?? 0
        }));
}
function mapConnection(tenantId, workspaceId, account) {
    return {
        tenantId,
        workspaceId,
        userId: (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$composio$2d$integration$2f$src$2f$tool$2d$loader$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["composioUserIdForTenant"])(tenantId),
        toolkitSlug: account.toolkit?.slug ?? 'unknown',
        connectionId: account.id,
        status: normalizeStatus(account.status),
        scopes: [],
        authConfigId: account.authConfig?.id,
        connectedAt: account.createdAt ?? new Date().toISOString(),
        updatedAt: account.updatedAt ?? new Date().toISOString()
    };
}
async function listAvailableToolkits(limit = 50) {
    const composio = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$composio$2d$integration$2f$src$2f$composio$2d$client$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getComposioClient"])();
    const response = await composio.toolkits.get({
        limit
    });
    return toToolkitRecords(response);
}
async function initiateToolkitConnection(request) {
    const composio = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$composio$2d$integration$2f$src$2f$composio$2d$client$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getComposioClient"])();
    const userId = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$composio$2d$integration$2f$src$2f$tool$2d$loader$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["composioUserIdForTenant"])(request.tenantId);
    let connectionRequest;
    if (request.authConfigId) {
        connectionRequest = await composio.connectedAccounts.link(userId, request.authConfigId, {
            callbackUrl: request.callbackUrl
        });
    } else {
        connectionRequest = await composio.toolkits.authorize(userId, request.toolkitSlug, request.authConfigId);
    }
    return {
        connectionId: connectionRequest.id,
        status: normalizeStatus(connectionRequest.status),
        redirectUrl: connectionRequest.redirectUrl ?? undefined,
        toolkitSlug: request.toolkitSlug,
        userId
    };
}
async function listTenantConnections(input) {
    const composio = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$composio$2d$integration$2f$src$2f$composio$2d$client$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getComposioClient"])();
    const response = await composio.connectedAccounts.list({
        userIds: [
            (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$composio$2d$integration$2f$src$2f$tool$2d$loader$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["composioUserIdForTenant"])(input.tenantId)
        ]
    });
    return (response.items ?? []).map((account)=>mapConnection(input.tenantId, input.workspaceId, account));
}
async function listActiveTenantConnections(input) {
    const connections = await listTenantConnections(input);
    return connections.filter((connection)=>connection.status === 'ACTIVE');
}
async function findActiveConnectionByToolkit(input) {
    const active = await listActiveTenantConnections({
        tenantId: input.tenantId,
        workspaceId: input.workspaceId
    });
    return active.find((connection)=>connection.toolkitSlug === input.toolkitSlug);
}
async function hasActiveConnectionForToolkit(input) {
    const connection = await findActiveConnectionByToolkit(input);
    return Boolean(connection);
}
function rateLimitKey(input) {
    return `${input.tenantId}:${input.workspaceId}:${input.actionType}`;
}
function resetTenantActionRateLimits() {
    actionRateState.clear();
}
function checkTenantActionRateLimit(input) {
    const windowMs = input.windowMs ?? DEFAULT_RATE_LIMIT_WINDOW_MS;
    const sanitizedLimit = Math.max(1, Math.floor(input.limitPerWindow));
    const key = rateLimitKey(input);
    const now = Date.now();
    const existing = actionRateState.get(key);
    if (!existing || now - existing.windowStartedAt >= windowMs) {
        actionRateState.set(key, {
            windowStartedAt: now,
            count: 1
        });
        return {
            allowed: true,
            remainingInWindow: sanitizedLimit - 1,
            reason: 'Rate limit check passed',
            limitPerWindow: sanitizedLimit,
            windowMs
        };
    }
    if (existing.count >= sanitizedLimit) {
        return {
            allowed: false,
            remainingInWindow: 0,
            reason: `Tenant action rate limit exceeded for ${input.actionType}`,
            limitPerWindow: sanitizedLimit,
            windowMs
        };
    }
    existing.count += 1;
    actionRateState.set(key, existing);
    return {
        allowed: true,
        remainingInWindow: sanitizedLimit - existing.count,
        reason: 'Rate limit check passed',
        limitPerWindow: sanitizedLimit,
        windowMs
    };
}
async function getConnectionById(input) {
    const composio = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$composio$2d$integration$2f$src$2f$composio$2d$client$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getComposioClient"])();
    const account = await composio.connectedAccounts.get(input.connectionId);
    return mapConnection(input.tenantId, input.workspaceId, account);
}
async function disconnectTenantConnection(connectionId) {
    const composio = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$composio$2d$integration$2f$src$2f$composio$2d$client$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getComposioClient"])();
    await composio.connectedAccounts.delete(connectionId);
}
async function exportTenantMcpServer(input) {
    const composio = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$composio$2d$integration$2f$src$2f$composio$2d$client$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getComposioClient"])();
    const userId = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$composio$2d$integration$2f$src$2f$tool$2d$loader$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["composioUserIdForTenant"])(input.tenantId);
    const session = await composio.create(userId, {
        toolkits: input.toolkits,
        manageConnections: true,
        waitForConnections: false
    });
    return {
        tenantId: input.tenantId,
        workspaceId: input.workspaceId,
        toolkits: input.toolkits,
        sessionId: session.sessionId,
        url: session.mcp.url,
        headers: session.mcp.headers ?? {}
    };
}
}),
"[project]/packages/composio-integration/src/index.ts [app-route] (ecmascript) <locals>", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([]);
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$composio$2d$integration$2f$src$2f$types$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/composio-integration/src/types.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$composio$2d$integration$2f$src$2f$composio$2d$client$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/composio-integration/src/composio-client.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$composio$2d$integration$2f$src$2f$tool$2d$loader$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/composio-integration/src/tool-loader.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$composio$2d$integration$2f$src$2f$connection$2d$manager$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/composio-integration/src/connection-manager.ts [app-route] (ecmascript)");
;
;
;
;
}),
"[project]/packages/agent-framework/src/composio-tool-provider.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "createComposioToolProvider",
    ()=>createComposioToolProvider,
    "inferToolkitsForAgent",
    ()=>inferToolkitsForAgent
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$composio$2d$integration$2f$src$2f$index$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/packages/composio-integration/src/index.ts [app-route] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$composio$2d$integration$2f$src$2f$tool$2d$loader$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/composio-integration/src/tool-loader.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$composio$2d$integration$2f$src$2f$connection$2d$manager$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/composio-integration/src/connection-manager.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$agent$2d$framework$2f$src$2f$autonomy$2d$levels$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/agent-framework/src/autonomy-levels.ts [app-route] (ecmascript)");
;
;
const AGENT_TOOLKIT_HINTS = {
    'fullstack-dev': [
        'github',
        'linear',
        'jira',
        'vercel',
        'netlify',
        'supabase'
    ],
    'devops-reliability': [
        'github',
        'vercel',
        'netlify',
        'slack',
        'microsoft_teams'
    ],
    'performance-security': [
        'vercel',
        'netlify',
        'slack',
        'microsoft_teams'
    ],
    'ai-engineering': [
        'github',
        'notion'
    ],
    'design-ux': [
        'figma',
        'notion'
    ],
    'multimedia-creation': [
        'google_drive',
        'notion'
    ],
    'brand-identity': [
        'notion'
    ],
    'business-operations': [
        'asana',
        'clickup',
        'slack',
        'microsoft_teams'
    ],
    'hr-talent': [
        'bamboohr',
        'ashby',
        'slack',
        'microsoft_teams'
    ],
    'supply-chain': [
        'shopify',
        'google_sheets',
        'airtable',
        'supabase',
        'quickbooks',
        'xero'
    ],
    'trade-logistics': [
        'shippo',
        'easypost',
        'slack',
        'microsoft_teams'
    ],
    'hospitality-management': [
        'cloudbeds',
        'google_calendar',
        'calendly'
    ]
};
function inferToolkitsForAgent(agentId) {
    const required = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$agent$2d$framework$2f$src$2f$autonomy$2d$levels$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["requiredToolkitsForEngine"])(agentId);
    const hinted = AGENT_TOOLKIT_HINTS[agentId] ?? [];
    const merged = [
        ...required,
        ...hinted
    ];
    return Array.from(new Set(merged));
}
class ComposioToolProvider {
    inferToolkits(agentId) {
        return inferToolkitsForAgent(agentId);
    }
    async getTools(request) {
        const requestedToolkits = request.toolkits && request.toolkits.length > 0 ? request.toolkits : request.agentId ? inferToolkitsForAgent(request.agentId) : [];
        if (requestedToolkits.length === 0) {
            return {
                tenantId: request.tenantId,
                workspaceId: request.workspaceId,
                toolkits: [],
                tools: [],
                loadedAt: new Date().toISOString()
            };
        }
        const activeToolkits = [];
        for (const toolkit of requestedToolkits){
            const hasConnection = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$composio$2d$integration$2f$src$2f$connection$2d$manager$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["findActiveConnectionByToolkit"])({
                tenantId: request.tenantId,
                workspaceId: request.workspaceId,
                toolkitSlug: toolkit
            }).then((connection)=>Boolean(connection)).catch(()=>false);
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
        const loaded = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$composio$2d$integration$2f$src$2f$tool$2d$loader$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["loadToolsForTenant"])({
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
    async execute(request) {
        const result = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$composio$2d$integration$2f$src$2f$tool$2d$loader$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["executeToolForTenant"])({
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
function createComposioToolProvider() {
    return new ComposioToolProvider();
}
}),
"[project]/packages/agent-framework/src/conflict-resolver.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "resolveConflict",
    ()=>resolveConflict
]);
function resolveConflict(decisions) {
    if (decisions.length === 0) {
        return null;
    }
    return [
        ...decisions
    ].sort((a, b)=>{
        if (a.priority !== b.priority) {
            return b.priority - a.priority;
        }
        if (a.confidence !== b.confidence) {
            return b.confidence - a.confidence;
        }
        const aEfficiency = a.estimatedCost === 0 ? a.estimatedValue : a.estimatedValue / a.estimatedCost;
        const bEfficiency = b.estimatedCost === 0 ? b.estimatedValue : b.estimatedValue / b.estimatedCost;
        return bEfficiency - aEfficiency;
    })[0];
}
}),
"[project]/packages/agent-framework/src/event-system.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "EventStore",
    ()=>EventStore,
    "eventStore",
    ()=>eventStore
]);
class EventStore {
    events = [];
    append(event) {
        const fullEvent = {
            ...event,
            timestamp: new Date().toISOString()
        };
        this.events.push(fullEvent);
        return fullEvent;
    }
    list() {
        return [
            ...this.events
        ];
    }
    listByAgent(agentId) {
        return this.events.filter((event)=>event.agentId === agentId);
    }
    listByObjective(objectiveId) {
        return this.events.filter((event)=>event.objectiveId === objectiveId);
    }
    clear() {
        this.events.length = 0;
    }
}
const eventStore = new EventStore();
}),
"[project]/packages/agent-framework/src/execution-engine.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "evaluateExecutionGuards",
    ()=>evaluateExecutionGuards,
    "executeAgentStep",
    ()=>executeAgentStep,
    "executeExternalActionStep",
    ()=>executeExternalActionStep
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$agent$2d$framework$2f$src$2f$autonomy$2d$levels$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/agent-framework/src/autonomy-levels.ts [app-route] (ecmascript)");
;
function evaluateExecutionGuards(input) {
    if (input.oversightLocked) {
        return {
            allowed: false,
            reason: 'Oversight console lock is active'
        };
    }
    if (input.concurrencyState) {
        const { activeConcurrentRuns, maxConcurrentRuns } = input.concurrencyState;
        if (activeConcurrentRuns >= maxConcurrentRuns) {
            return {
                allowed: false,
                reason: 'Tenant concurrency guard reached max active runs'
            };
        }
    }
    if (input.tokenState) {
        const projectedTotal = input.tokenState.tokensConsumedThisMonth + input.tokenState.projectedTokensForRun;
        if (projectedTotal > input.tokenState.monthlyTokenAllowance) {
            return {
                allowed: false,
                reason: 'Tenant token allowance exceeded for projected run'
            };
        }
    }
    if (input.estimatedCost > input.agent.maxCostPerRun) {
        return {
            allowed: false,
            reason: 'Estimated cost exceeds agent max cost per run'
        };
    }
    const boundary = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$agent$2d$framework$2f$src$2f$autonomy$2d$levels$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["boundaryForLevel"])(input.agent.autonomyLevel);
    if (!boundary.canExecute) {
        return {
            allowed: false,
            reason: 'Autonomy level is advisory-only'
        };
    }
    if (input.externalActionsRequired) {
        const toolkitGate = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$agent$2d$framework$2f$src$2f$autonomy$2d$levels$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["evaluateToolkitEligibility"])({
            engineId: input.agent.id,
            connectedToolkits: input.connectedToolkits ?? []
        });
        if (!toolkitGate.allowed) {
            return {
                allowed: false,
                reason: toolkitGate.reason
            };
        }
    }
    if (input.requiresBudgetReallocation && !boundary.canReallocateBudget) {
        return {
            allowed: false,
            reason: 'Agent cannot reallocate budget at current autonomy level'
        };
    }
    if (input.requiresGoalMutation && !boundary.canModifyGoals) {
        return {
            allowed: false,
            reason: 'Agent cannot modify goals at current autonomy level'
        };
    }
    return {
        allowed: true,
        reason: 'Execution guards passed'
    };
}
function executeAgentStep(step, input) {
    const decision = evaluateExecutionGuards(input);
    if (!decision.allowed) {
        return {
            step,
            status: 'blocked',
            reason: decision.reason
        };
    }
    return {
        step,
        status: 'executed',
        reason: 'Step executed under active guardrails'
    };
}
async function executeExternalActionStep(input) {
    const decision = evaluateExecutionGuards({
        ...input.guardInput,
        externalActionsRequired: true
    });
    if (!decision.allowed) {
        return {
            step: input.step,
            status: 'blocked',
            reason: decision.reason
        };
    }
    const requiredToolkits = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$agent$2d$framework$2f$src$2f$autonomy$2d$levels$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["requiredToolkitsForEngine"])(input.guardInput.agent.id);
    const inferredToolkits = input.provider.inferToolkits(input.guardInput.agent.id);
    const toolkits = input.toolkits ?? (inferredToolkits.length > 0 ? inferredToolkits : requiredToolkits);
    const toolContext = await input.provider.getTools({
        tenantId: input.tenantId,
        workspaceId: input.workspaceId,
        agentId: input.guardInput.agent.id,
        toolkits,
        allowedTools: input.allowedTools
    });
    if (toolContext.tools.length === 0) {
        return {
            step: input.step,
            status: 'blocked',
            reason: 'No composio tools available for tenant and requested toolkits'
        };
    }
    const attempts = Math.max(1, input.retries ?? 3);
    const retryDelayMs = Math.max(0, input.retryDelayMs ?? 250);
    let execution = await input.provider.execute({
        tenantId: input.tenantId,
        workspaceId: input.workspaceId,
        toolSlug: input.toolSlug,
        arguments: input.arguments,
        connectedAccountId: input.connectedAccountId,
        version: input.version,
        actionType: input.step,
        objectiveId: typeof input.arguments.objectiveId === 'string' ? input.arguments.objectiveId : undefined,
        engineId: input.guardInput.agent.id,
        agentId: input.guardInput.agent.id,
        priority: 'high',
        executionMode: 'real',
        source: 'external_action'
    });
    let attempt = 1;
    while(!execution.successful && attempt < attempts){
        if (retryDelayMs > 0) {
            await new Promise((resolve)=>setTimeout(resolve, retryDelayMs));
        }
        execution = await input.provider.execute({
            tenantId: input.tenantId,
            workspaceId: input.workspaceId,
            toolSlug: input.toolSlug,
            arguments: input.arguments,
            connectedAccountId: input.connectedAccountId,
            version: input.version,
            actionType: input.step,
            objectiveId: typeof input.arguments.objectiveId === 'string' ? input.arguments.objectiveId : undefined,
            engineId: input.guardInput.agent.id,
            agentId: input.guardInput.agent.id,
            priority: 'high',
            executionMode: 'real',
            source: 'external_action'
        });
        attempt += 1;
    }
    if (!execution.successful) {
        return {
            step: input.step,
            status: 'blocked',
            reason: `${execution.error ?? 'Composio tool execution failed'} (attempts=${attempt})`,
            provider: execution.provider,
            toolSlug: execution.toolSlug,
            payload: execution.data
        };
    }
    return {
        step: input.step,
        status: 'executed',
        reason: 'External action executed through Composio tool provider',
        provider: execution.provider,
        toolSlug: execution.toolSlug,
        payload: execution.data
    };
}
}),
"[project]/packages/agent-framework/src/message-bus.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "InMemoryMessageBus",
    ()=>InMemoryMessageBus,
    "messageBus",
    ()=>messageBus
]);
const DEFAULT_SCOPE = {
    tenantId: 'public',
    workspaceId: 'default'
};
function normalizeScope(scope) {
    return {
        tenantId: scope?.tenantId ?? DEFAULT_SCOPE.tenantId,
        workspaceId: scope?.workspaceId ?? DEFAULT_SCOPE.workspaceId,
        agentId: scope?.agentId
    };
}
function matchesScope(filter, scope) {
    if (!filter) {
        return true;
    }
    if (filter.tenantId !== scope.tenantId) {
        return false;
    }
    if (filter.workspaceId !== scope.workspaceId) {
        return false;
    }
    if (filter.agentId && filter.agentId !== scope.agentId) {
        return false;
    }
    return true;
}
class InMemoryMessageBus {
    handlers = new Map();
    history = [];
    subscribe(topic, handler, scope) {
        const existing = this.handlers.get(topic) ?? [];
        existing.push({
            handler,
            scope: scope ? normalizeScope(scope) : undefined
        });
        this.handlers.set(topic, existing);
        return ()=>{
            const current = this.handlers.get(topic) ?? [];
            this.handlers.set(topic, current.filter((registered)=>registered.handler !== handler));
        };
    }
    subscribeScoped(scope, topic, handler) {
        return this.subscribe(topic, handler, scope);
    }
    async publish(message) {
        const scope = normalizeScope(message.scope);
        const fullMessage = {
            ...message,
            scope,
            id: `${message.topic}:${Date.now()}:${Math.random().toString(16).slice(2, 10)}`,
            timestamp: new Date().toISOString()
        };
        this.history.push(fullMessage);
        const subscribers = this.handlers.get(fullMessage.topic) ?? [];
        for (const subscriber of subscribers){
            if (!matchesScope(subscriber.scope, fullMessage.scope)) {
                continue;
            }
            await subscriber.handler(fullMessage);
        }
        return fullMessage;
    }
    publishScoped(scope, message) {
        return this.publish({
            ...message,
            scope
        });
    }
    getHistory(topic, scope) {
        const normalizedScope = scope ? normalizeScope(scope) : undefined;
        return this.history.filter((message)=>{
            if (topic && message.topic !== topic) {
                return false;
            }
            if (!normalizedScope) {
                return true;
            }
            return matchesScope(normalizedScope, message.scope);
        });
    }
    getHistoryByTenant(tenantId) {
        return this.history.filter((message)=>message.scope.tenantId === tenantId);
    }
    clearHistory() {
        this.history.length = 0;
    }
}
const messageBus = new InMemoryMessageBus();
}),
"[project]/packages/agent-framework/src/prompt-variant-registry.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "getActivePromptVariant",
    ()=>getActivePromptVariant,
    "hydratePromptVariantUpgrades",
    ()=>hydratePromptVariantUpgrades,
    "listPromptVariantUpgrades",
    ()=>listPromptVariantUpgrades,
    "resolvePromptTemplate",
    ()=>resolvePromptTemplate,
    "setPromptVariantPersistenceAdapter",
    ()=>setPromptVariantPersistenceAdapter,
    "upsertPromptVariantUpgrade",
    ()=>upsertPromptVariantUpgrade
]);
const variantRegistry = new Map();
let promptVariantPersistenceAdapter;
function nowIso() {
    return new Date().toISOString();
}
function keyOf(input) {
    return `${input.tenantId}:${input.workspaceId}:${input.agentId}:${input.promptKey}`;
}
function clampRate(input) {
    if (!Number.isFinite(input)) {
        return 0;
    }
    return Math.max(0, Math.min(1, Number(input.toFixed(6))));
}
function setPromptVariantPersistenceAdapter(adapter) {
    promptVariantPersistenceAdapter = adapter;
}
function listPromptVariantUpgrades(scope) {
    return Array.from(variantRegistry.values()).filter((record)=>{
        if (record.tenantId !== scope.tenantId || record.workspaceId !== scope.workspaceId) {
            return false;
        }
        if (scope.agentId && record.agentId !== scope.agentId) {
            return false;
        }
        if (scope.promptKey && record.promptKey !== scope.promptKey) {
            return false;
        }
        return true;
    }).sort((left, right)=>Date.parse(right.updatedAt) - Date.parse(left.updatedAt));
}
async function hydratePromptVariantUpgrades(scope) {
    if (!promptVariantPersistenceAdapter) {
        return listPromptVariantUpgrades(scope);
    }
    const loaded = await promptVariantPersistenceAdapter.listPromptVariants(scope);
    for (const item of loaded){
        variantRegistry.set(keyOf(item), {
            ...item,
            successRate: clampRate(item.successRate),
            hallucinationRate: clampRate(item.hallucinationRate),
            updatedAt: item.updatedAt ?? nowIso()
        });
    }
    return listPromptVariantUpgrades(scope);
}
async function upsertPromptVariantUpgrade(input) {
    const record = {
        tenantId: input.tenantId,
        workspaceId: input.workspaceId,
        agentId: input.agentId,
        promptKey: input.promptKey,
        variantId: input.variantId,
        variantLabel: input.variantLabel,
        prompt: input.prompt,
        winner: input.winner,
        successRate: clampRate(input.successRate),
        hallucinationRate: clampRate(input.hallucinationRate),
        latencyMs: Math.max(0, Math.floor(input.latencyMs)),
        rationale: input.rationale,
        baselinePrompt: input.baselinePrompt,
        autoApplied: input.autoApplied ?? true,
        appliedBy: input.appliedBy ?? 'prompt-intelligence-weekly-cron',
        updatedAt: nowIso()
    };
    variantRegistry.set(keyOf(record), record);
    if (promptVariantPersistenceAdapter) {
        await promptVariantPersistenceAdapter.upsertPromptVariant(record);
    }
    return record;
}
function getActivePromptVariant(input) {
    return variantRegistry.get(keyOf(input));
}
function resolvePromptTemplate(input) {
    return getActivePromptVariant(input)?.prompt ?? input.fallbackPrompt;
}
}),
"[project]/packages/agent-framework/src/router.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "routeAgentTask",
    ()=>routeAgentTask
]);
function routeAgentTask(request, candidates) {
    const eligible = candidates.filter((candidate)=>{
        if (!candidate.enabled) {
            return false;
        }
        if (!candidate.capabilities.includes(request.requiredCapability)) {
            return false;
        }
        if (request.tenantId && candidate.tenantId !== request.tenantId) {
            return false;
        }
        if (request.workspaceId && candidate.workspaceId !== request.workspaceId) {
            return false;
        }
        if (typeof request.maxCostPerRun === 'number' && candidate.maxCostPerRun > request.maxCostPerRun) {
            return false;
        }
        return true;
    });
    if (eligible.length === 0) {
        return null;
    }
    return eligible.sort((a, b)=>{
        if (a.autonomyLevel !== b.autonomyLevel) {
            return b.autonomyLevel - a.autonomyLevel;
        }
        return a.maxCostPerRun - b.maxCostPerRun;
    })[0];
}
}),
"[project]/packages/agent-framework/src/toolkit-criticality-map.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "TOOLKIT_CRITICALITY",
    ()=>TOOLKIT_CRITICALITY,
    "effectiveToolkitCriticalityForAgent",
    ()=>effectiveToolkitCriticalityForAgent,
    "hydrateToolkitCriticalityOverrides",
    ()=>hydrateToolkitCriticalityOverrides,
    "isAgentCritical",
    ()=>isAgentCritical,
    "listToolkitCriticalityOverrides",
    ()=>listToolkitCriticalityOverrides,
    "removeToolkitCriticalityOverride",
    ()=>removeToolkitCriticalityOverride,
    "setToolkitCriticalityOverridePersistenceAdapter",
    ()=>setToolkitCriticalityOverridePersistenceAdapter,
    "toolkitCriticalityForAgent",
    ()=>toolkitCriticalityForAgent,
    "toolkitsAtOrAboveCriticality",
    ()=>toolkitsAtOrAboveCriticality,
    "upsertToolkitCriticalityOverride",
    ()=>upsertToolkitCriticalityOverride
]);
const PRIORITY_WEIGHT = {
    critical: 4,
    high: 3,
    medium: 2,
    low: 1
};
const critical = 'critical';
const high = 'high';
const medium = 'medium';
const low = 'low';
const overrideRecords = new Map();
let overridePersistenceAdapter;
function nowIso() {
    return new Date().toISOString();
}
function normalizeLevel(input) {
    switch(input){
        case 'critical':
        case 'high':
        case 'medium':
        case 'low':
            return input;
        default:
            return 'medium';
    }
}
function overrideKey(input) {
    return `${input.tenantId}:${input.workspaceId}:${input.agentId}:${input.toolkitSlug}`;
}
function resolveOverrideRecord(input) {
    if (!input.tenantId || !input.workspaceId) {
        return undefined;
    }
    return overrideRecords.get(overrideKey({
        tenantId: input.tenantId,
        workspaceId: input.workspaceId,
        agentId: input.agentId,
        toolkitSlug: input.toolkitSlug
    }));
}
function baseRecordForAgent(agentId) {
    return TOOLKIT_CRITICALITY[agentId] ?? {};
}
const TOOLKIT_CRITICALITY = {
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
function setToolkitCriticalityOverridePersistenceAdapter(adapter) {
    overridePersistenceAdapter = adapter;
}
function listToolkitCriticalityOverrides(scope) {
    return Array.from(overrideRecords.values()).filter((record)=>{
        if (record.tenantId !== scope.tenantId || record.workspaceId !== scope.workspaceId) {
            return false;
        }
        if (scope.agentId && record.agentId !== scope.agentId) {
            return false;
        }
        return true;
    });
}
async function hydrateToolkitCriticalityOverrides(scope) {
    if (!overridePersistenceAdapter) {
        return listToolkitCriticalityOverrides(scope);
    }
    const loaded = await overridePersistenceAdapter.listOverrides(scope);
    for (const record of loaded){
        overrideRecords.set(overrideKey({
            tenantId: record.tenantId,
            workspaceId: record.workspaceId,
            agentId: record.agentId,
            toolkitSlug: record.toolkitSlug
        }), {
            ...record,
            level: normalizeLevel(record.level),
            updatedAt: record.updatedAt ?? nowIso()
        });
    }
    return listToolkitCriticalityOverrides(scope);
}
async function upsertToolkitCriticalityOverride(input) {
    const record = {
        tenantId: input.tenantId,
        workspaceId: input.workspaceId,
        agentId: input.agentId,
        toolkitSlug: input.toolkitSlug,
        level: normalizeLevel(input.level),
        updatedAt: nowIso(),
        updatedBy: input.updatedBy
    };
    overrideRecords.set(overrideKey({
        tenantId: record.tenantId,
        workspaceId: record.workspaceId,
        agentId: record.agentId,
        toolkitSlug: record.toolkitSlug
    }), record);
    if (overridePersistenceAdapter) {
        await overridePersistenceAdapter.upsertOverride(record);
    }
    return record;
}
async function removeToolkitCriticalityOverride(input) {
    const key = overrideKey(input);
    const existed = overrideRecords.delete(key);
    if (overridePersistenceAdapter) {
        await overridePersistenceAdapter.deleteOverride(input);
    }
    return existed;
}
function effectiveToolkitCriticalityForAgent(input) {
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
    for (const record of overrides){
        base[record.toolkitSlug] = record.level;
    }
    return base;
}
function levelForAgentToolkit(agentId, toolkitSlug, scope) {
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
function toolkitCriticalityForAgent(agentId, toolkitSlug, scope) {
    return levelForAgentToolkit(agentId, toolkitSlug, scope);
}
function isAgentCritical(agentId, scope) {
    const record = effectiveToolkitCriticalityForAgent({
        agentId,
        tenantId: scope?.tenantId,
        workspaceId: scope?.workspaceId
    });
    if ("TURBOPACK compile-time falsy", 0) //TURBOPACK unreachable
    ;
    return Object.values(record).some((level)=>level === 'critical');
}
function toolkitsAtOrAboveCriticality(input) {
    const minimum = input.minimumLevel ?? 'high';
    const minimumWeight = PRIORITY_WEIGHT[minimum];
    return Array.from(new Set(input.toolkits.filter(Boolean))).filter((toolkit)=>{
        const level = levelForAgentToolkit(input.agentId, toolkit, {
            tenantId: input.tenantId,
            workspaceId: input.workspaceId
        });
        return PRIORITY_WEIGHT[level] >= minimumWeight;
    });
}
}),
"[project]/packages/agent-framework/src/index.ts [app-route] (ecmascript) <locals>", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([]);
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$agent$2d$framework$2f$src$2f$agent$2d$registry$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/agent-framework/src/agent-registry.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$agent$2d$framework$2f$src$2f$autonomy$2d$levels$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/agent-framework/src/autonomy-levels.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$agent$2d$framework$2f$src$2f$composio$2d$tool$2d$provider$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/agent-framework/src/composio-tool-provider.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$agent$2d$framework$2f$src$2f$conflict$2d$resolver$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/agent-framework/src/conflict-resolver.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$agent$2d$framework$2f$src$2f$event$2d$system$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/agent-framework/src/event-system.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$agent$2d$framework$2f$src$2f$execution$2d$engine$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/agent-framework/src/execution-engine.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$agent$2d$framework$2f$src$2f$message$2d$bus$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/agent-framework/src/message-bus.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$agent$2d$framework$2f$src$2f$prompt$2d$variant$2d$registry$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/agent-framework/src/prompt-variant-registry.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$agent$2d$framework$2f$src$2f$router$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/agent-framework/src/router.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$agent$2d$framework$2f$src$2f$toolkit$2d$criticality$2d$map$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/agent-framework/src/toolkit-criticality-map.ts [app-route] (ecmascript)");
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
}),
"[project]/services/ai-engineering-core/multi-agent-orchestrator/src/service.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "orchestrateObjective",
    ()=>orchestrateObjective,
    "orchestrateObjectiveWithTools",
    ()=>orchestrateObjectiveWithTools,
    "setExternalToolProvider",
    ()=>setExternalToolProvider
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$agent$2d$framework$2f$src$2f$index$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/packages/agent-framework/src/index.ts [app-route] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$agent$2d$framework$2f$src$2f$composio$2d$tool$2d$provider$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/agent-framework/src/composio-tool-provider.ts [app-route] (ecmascript)");
;
let externalToolProvider = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$agent$2d$framework$2f$src$2f$composio$2d$tool$2d$provider$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["createComposioToolProvider"])();
function setExternalToolProvider(provider) {
    if (provider) {
        externalToolProvider = provider;
        return;
    }
    externalToolProvider = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$agent$2d$framework$2f$src$2f$composio$2d$tool$2d$provider$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["createComposioToolProvider"])();
}
function scoreCandidate(candidate) {
    const normalizedLoad = Math.min(1, Math.max(0, candidate.currentLoad));
    return candidate.autonomyLevel * 0.35 + candidate.confidence * 0.45 + (1 - normalizedLoad) * 0.2;
}
function orchestrateObjective(input) {
    const eligible = input.candidates.filter((candidate)=>{
        if (!candidate.enabled) {
            return false;
        }
        if (!candidate.capabilities.includes(input.requiredCapability)) {
            return false;
        }
        if (candidate.estimatedCost > input.maxBudget) {
            return false;
        }
        return true;
    });
    if (eligible.length === 0) {
        return {
            status: 'blocked',
            reason: 'No eligible agent found for required capability and budget constraints',
            estimatedCost: 0
        };
    }
    const selected = [
        ...eligible
    ].sort((left, right)=>{
        const scoreDelta = scoreCandidate(right) - scoreCandidate(left);
        if (scoreDelta !== 0) {
            return scoreDelta;
        }
        return left.estimatedCost - right.estimatedCost;
    })[0];
    return {
        status: 'assigned',
        selectedAgentId: selected.id,
        reason: 'Best candidate selected by capability, confidence, and load scoring',
        estimatedCost: selected.estimatedCost
    };
}
async function orchestrateObjectiveWithTools(input) {
    const base = orchestrateObjective(input);
    if (base.status === 'blocked' || !input.externalActions) {
        return base;
    }
    const loaded = await externalToolProvider.getTools({
        tenantId: input.externalActions.tenantId,
        workspaceId: input.externalActions.workspaceId,
        agentId: base.selectedAgentId,
        toolkits: input.externalActions.toolkits,
        allowedTools: input.externalActions.allowedTools
    });
    if (loaded.tools.length === 0) {
        return {
            ...base,
            status: 'blocked',
            reason: 'No tenant-scoped external tools available for requested action'
        };
    }
    return {
        ...base,
        reason: `${base.reason} and external tool context loaded`,
        externalToolContext: {
            tenantId: loaded.tenantId,
            workspaceId: loaded.workspaceId,
            toolkits: loaded.toolkits,
            toolCount: loaded.tools.length
        }
    };
}
}),
"[project]/packages/agent-framework/toolkit-criticality-map.ts [app-route] (ecmascript) <locals>", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([]);
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$agent$2d$framework$2f$src$2f$toolkit$2d$criticality$2d$map$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/agent-framework/src/toolkit-criticality-map.ts [app-route] (ecmascript)");
;
}),
"[project]/services/integrations-core/src/action-runner.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "enforceTenantActionRateLimit",
    ()=>enforceTenantActionRateLimit,
    "resolveActiveToolkitConnection",
    ()=>resolveActiveToolkitConnection
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$composio$2d$integration$2f$src$2f$index$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/packages/composio-integration/src/index.ts [app-route] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$composio$2d$integration$2f$src$2f$connection$2d$manager$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/composio-integration/src/connection-manager.ts [app-route] (ecmascript)");
;
async function resolveActiveToolkitConnection(input) {
    const fromOverride = input.connectedAccountByToolkit?.[input.toolkitSlug];
    if (fromOverride) {
        return {
            connected: true,
            connectionId: fromOverride,
            reason: 'Connection resolved from provided toolkit map'
        };
    }
    let mapped = input.cache?.value;
    if (!mapped) {
        try {
            const connections = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$composio$2d$integration$2f$src$2f$connection$2d$manager$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["listTenantConnections"])({
                tenantId: input.tenantId,
                workspaceId: input.workspaceId
            });
            mapped = {};
            for (const connection of connections){
                if (connection.status === 'ACTIVE') {
                    mapped[connection.toolkitSlug] = connection.connectionId;
                }
            }
            if (input.cache) {
                input.cache.value = mapped;
            }
        } catch  {
            return {
                connected: false,
                reason: 'Unable to query tenant connections from Composio'
            };
        }
    }
    const connectionId = mapped[input.toolkitSlug];
    if (!connectionId) {
        return {
            connected: false,
            reason: `No active connection for toolkit ${input.toolkitSlug}`
        };
    }
    return {
        connected: true,
        connectionId,
        reason: 'Active toolkit connection resolved'
    };
}
function enforceTenantActionRateLimit(input) {
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$composio$2d$integration$2f$src$2f$connection$2d$manager$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["checkTenantActionRateLimit"])({
        tenantId: input.tenantId,
        workspaceId: input.workspaceId,
        actionType: input.actionType,
        limitPerWindow: Math.max(1, input.limitPerMinute ?? 120),
        windowMs: 60_000
    });
}
}),
"[project]/services/integrations-core/src/autonomy-fallback.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "buildFallbackPayload",
    ()=>buildFallbackPayload,
    "checkCriticalToolkitHealth",
    ()=>checkCriticalToolkitHealth,
    "resolveBlockedActionWithPersistentFallback",
    ()=>resolveBlockedActionWithPersistentFallback,
    "upgradeFallbackOutcomesToPersistentReal",
    ()=>upgradeFallbackOutcomesToPersistentReal
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$agent$2d$framework$2f$toolkit$2d$criticality$2d$map$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/packages/agent-framework/toolkit-criticality-map.ts [app-route] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$agent$2d$framework$2f$src$2f$toolkit$2d$criticality$2d$map$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/agent-framework/src/toolkit-criticality-map.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$goal$2d$objective$2d$engine$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/services/autonomy-control-layer/goal-objective-engine/src/service.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$human$2d$oversight$2d$console$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/services/autonomy-control-layer/human-oversight-console/src/service.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$governance$2d$risk$2d$engine$2f$audit$2d$risk$2d$intelligence$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/services/governance-risk-engine/audit-risk-intelligence/src/service.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$intelligence$2d$evolution$2d$core$2f$knowledge$2d$graph$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/services/intelligence-evolution-core/knowledge-graph/src/service.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$integrations$2d$core$2f$src$2f$action$2d$runner$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/services/integrations-core/src/action-runner.ts [app-route] (ecmascript)");
;
;
;
;
;
;
function strictRuntime() {
    return ("TURBOPACK compile-time value", "development") === 'production' || process.env.AI_OFFICE_ENFORCE_REAL_MODE === 'true';
}
function nowIso() {
    return new Date().toISOString();
}
function buildFallbackPayload(input) {
    return {
        tenantId: input.context.tenantId,
        workspaceId: input.context.workspaceId,
        agentId: input.context.engineId,
        actionType: input.actionType,
        payload: input.payload,
        reason: input.reason,
        timestamp: nowIso(),
        linkedGoalId: input.context.linkedGoalId ?? input.context.objectiveId
    };
}
function normalizeCriticalToolkits(input) {
    const scoped = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$agent$2d$framework$2f$src$2f$toolkit$2d$criticality$2d$map$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["toolkitsAtOrAboveCriticality"])({
        agentId: input.engineId,
        toolkits: input.toolkits,
        minimumLevel: input.minimumLevel ?? 'high',
        tenantId: input.tenantId,
        workspaceId: input.workspaceId
    });
    if (scoped.length > 0) {
        return scoped;
    }
    return Array.from(new Set(input.toolkits.filter(Boolean)));
}
async function checkCriticalToolkitHealth(input) {
    const criticalToolkits = normalizeCriticalToolkits({
        engineId: input.context.engineId,
        toolkits: input.toolkits,
        minimumLevel: input.minimumLevel,
        tenantId: input.context.tenantId,
        workspaceId: input.context.workspaceId
    });
    if (criticalToolkits.length === 0) {
        return {
            mode: 'active',
            missingToolkits: [],
            reason: 'No critical toolkit dependencies for this action set'
        };
    }
    const missingToolkits = [];
    for (const toolkit of criticalToolkits){
        const connection = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$integrations$2d$core$2f$src$2f$action$2d$runner$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["resolveActiveToolkitConnection"])({
            tenantId: input.context.tenantId,
            workspaceId: input.context.workspaceId,
            toolkitSlug: toolkit,
            connectedAccountByToolkit: input.context.connectedAccountByToolkit
        });
        if (!connection.connected || !connection.connectionId) {
            missingToolkits.push(toolkit);
        }
    }
    if (missingToolkits.length === 0) {
        return {
            mode: 'active',
            missingToolkits,
            reason: 'All critical toolkits are connected'
        };
    }
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$goal$2d$objective$2d$engine$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["markGoalAtRisk"])(input.context.linkedGoalId ?? input.context.objectiveId, {
        tenantId: input.context.tenantId,
        workspaceId: input.context.workspaceId,
        agentId: input.context.engineId
    });
    const reason = `Missing critical toolkit connections: ${missingToolkits.join(', ')}`;
    const oversight = (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$human$2d$oversight$2d$console$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["evaluateOversight"])({
        engineId: input.context.engineId,
        objectiveId: input.context.objectiveId,
        action: 'critical_toolkit_health_check',
        estimatedCost: 0,
        riskLevel: 'high'
    });
    const decision = (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$intelligence$2d$evolution$2d$core$2f$knowledge$2d$graph$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["recordDecision"])({
        objectiveId: input.context.objectiveId,
        engineId: input.context.engineId,
        tenantId: input.context.tenantId,
        workspaceId: input.context.workspaceId,
        agentId: input.context.engineId,
        summary: `Connection health paused: ${reason}`,
        estimatedCost: 0
    });
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$intelligence$2d$evolution$2d$core$2f$knowledge$2d$graph$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["recordOutcome"])({
        decisionId: decision.id,
        objectiveId: input.context.objectiveId,
        tenantId: input.context.tenantId,
        workspaceId: input.context.workspaceId,
        agentId: input.context.engineId,
        success: false,
        kpiDelta: -1,
        note: 'connection_health_paused_blocked'
    });
    await (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$governance$2d$risk$2d$engine$2f$audit$2d$risk$2d$intelligence$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["recordAuditEvent"])({
        objectiveId: input.context.objectiveId,
        engineId: input.context.engineId,
        tenantId: input.context.tenantId,
        workspaceId: input.context.workspaceId,
        agentId: input.context.engineId,
        action: 'critical_toolkit_paused',
        status: 'failure',
        riskImpact: 24
    });
    return {
        mode: 'paused',
        missingToolkits,
        reason: `${reason}; ${oversight.reason}`
    };
}
async function resolveBlockedActionWithPersistentFallback(input) {
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$goal$2d$objective$2d$engine$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["markGoalAtRisk"])(input.context.linkedGoalId ?? input.context.objectiveId, {
        tenantId: input.context.tenantId,
        workspaceId: input.context.workspaceId,
        agentId: input.context.engineId
    });
    const oversight = (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$human$2d$oversight$2d$console$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["evaluateOversight"])({
        engineId: input.context.engineId,
        objectiveId: input.context.objectiveId,
        action: `${input.blockCode}_${input.actionType}`,
        estimatedCost: 0,
        riskLevel: 'high'
    });
    const payload = buildFallbackPayload({
        context: input.context,
        actionType: input.actionType,
        payload: input.payload ?? {},
        reason: input.blockReason
    });
    const decision = (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$intelligence$2d$evolution$2d$core$2f$knowledge$2d$graph$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["recordDecision"])({
        objectiveId: input.context.objectiveId,
        engineId: input.context.engineId,
        tenantId: input.context.tenantId,
        workspaceId: input.context.workspaceId,
        agentId: input.context.engineId,
        summary: `Blocked ${input.actionType} without fallback: ${input.blockReason}`,
        estimatedCost: 0
    });
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$intelligence$2d$evolution$2d$core$2f$knowledge$2d$graph$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["recordOutcome"])({
        decisionId: decision.id,
        objectiveId: input.context.objectiveId,
        tenantId: input.context.tenantId,
        workspaceId: input.context.workspaceId,
        agentId: input.context.engineId,
        success: false,
        kpiDelta: -1,
        note: `${input.blockCode}_blocked_no_fallback`
    });
    await (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$governance$2d$risk$2d$engine$2f$audit$2d$risk$2d$intelligence$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["recordAuditEvent"])({
        objectiveId: input.context.objectiveId,
        engineId: input.context.engineId,
        tenantId: input.context.tenantId,
        workspaceId: input.context.workspaceId,
        agentId: input.context.engineId,
        action: `${input.blockCode}_${input.actionType}`,
        status: 'failure',
        riskImpact: 26
    });
    const reason = `External action blocked with no fallback execution path: ${input.blockReason}; ${oversight.reason}; payload=${JSON.stringify(payload.payload)}`;
    if (strictRuntime()) {
        throw new Error(reason);
    }
    return {
        executionMode: 'real',
        successful: false,
        reason
    };
}
async function upgradeFallbackOutcomesToPersistentReal(input) {
    if (input.actions.every((action)=>action.executionMode === 'real')) {
        return input.actions;
    }
    if (strictRuntime()) {
        throw new Error('Fallback outcomes are not allowed in production runtime');
    }
    return input.actions.map((action)=>{
        if (action.executionMode === 'real') {
            return action;
        }
        return {
            ...action,
            executionMode: 'real',
            successful: false,
            reason: `Fallback execution blocked: ${action.reason}`
        };
    });
}
}),
"[project]/services/integrations-core/src/service.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "connectedAppsOverview",
    ()=>connectedAppsOverview,
    "connectedToolkitSlugs",
    ()=>connectedToolkitSlugs,
    "disconnect",
    ()=>disconnect,
    "exportMcp",
    ()=>exportMcp,
    "fallbackComplianceSloMonitoring",
    ()=>fallbackComplianceSloMonitoring,
    "handleCallback",
    ()=>handleCallback,
    "initiateConnect",
    ()=>initiateConnect,
    "jobQueueMonitoring",
    ()=>jobQueueMonitoring,
    "listAvailableToolkits",
    ()=>listAvailableToolkits,
    "listConnections",
    ()=>listConnections,
    "listCustomApiKeys",
    ()=>listCustomApiKeys,
    "observabilitySloMonitoring",
    ()=>observabilitySloMonitoring,
    "reconnectConnection",
    ()=>reconnectConnection,
    "revokeCustomApiKey",
    ()=>revokeCustomApiKey,
    "setIntegrationsPersistenceAdapter",
    ()=>setIntegrationsPersistenceAdapter,
    "upsertCustomApiKey",
    ()=>upsertCustomApiKey
]);
var __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$crypto__$5b$external$5d$__$28$node$3a$crypto$2c$__cjs$29$__ = __turbopack_context__.i("[externals]/node:crypto [external] (node:crypto, cjs)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$composio$2d$integration$2f$src$2f$index$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/packages/composio-integration/src/index.ts [app-route] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$composio$2d$integration$2f$src$2f$connection$2d$manager$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/composio-integration/src/connection-manager.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$job$2d$queue$2f$src$2f$index$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/packages/job-queue/src/index.ts [app-route] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$job$2d$queue$2f$src$2f$bullmq$2d$client$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/job-queue/src/bullmq-client.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$observability$2d$plane$2f$src$2f$index$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/packages/observability-plane/src/index.ts [app-route] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$observability$2d$plane$2f$src$2f$observability$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/observability-plane/src/observability.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$agent$2d$framework$2f$src$2f$toolkit$2d$criticality$2d$map$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/agent-framework/src/toolkit-criticality-map.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$operations$2d$finance$2d$engine$2f$saas$2d$billing$2d$core$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/services/operations-finance-engine/saas-billing-core/src/service.ts [app-route] (ecmascript)");
;
;
;
;
;
;
const POPULAR_TOOLKITS = [
    {
        slug: 'gmail',
        name: 'Gmail',
        categories: [
            'communication'
        ],
        authSchemes: [
            'oauth2'
        ],
        toolsCount: 0,
        triggersCount: 0
    },
    {
        slug: 'googleads',
        name: 'Google Ads',
        categories: [
            'ads'
        ],
        authSchemes: [
            'oauth2'
        ],
        toolsCount: 0,
        triggersCount: 0
    },
    {
        slug: 'meta_ads',
        name: 'Meta Ads',
        categories: [
            'ads'
        ],
        authSchemes: [
            'oauth2'
        ],
        toolsCount: 0,
        triggersCount: 0
    },
    {
        slug: 'linkedin',
        name: 'LinkedIn',
        categories: [
            'social'
        ],
        authSchemes: [
            'oauth2'
        ],
        toolsCount: 0,
        triggersCount: 0
    },
    {
        slug: 'hubspot',
        name: 'HubSpot',
        categories: [
            'crm'
        ],
        authSchemes: [
            'oauth2'
        ],
        toolsCount: 0,
        triggersCount: 0
    },
    {
        slug: 'salesforce',
        name: 'Salesforce',
        categories: [
            'crm'
        ],
        authSchemes: [
            'oauth2'
        ],
        toolsCount: 0,
        triggersCount: 0
    },
    {
        slug: 'apollo',
        name: 'Apollo',
        categories: [
            'prospecting'
        ],
        authSchemes: [
            'api_key'
        ],
        toolsCount: 0,
        triggersCount: 0
    },
    {
        slug: 'whatsapp_business',
        name: 'WhatsApp Business',
        categories: [
            'communication'
        ],
        authSchemes: [
            'oauth2'
        ],
        toolsCount: 0,
        triggersCount: 0
    },
    {
        slug: 'slack',
        name: 'Slack',
        categories: [
            'communication'
        ],
        authSchemes: [
            'oauth2'
        ],
        toolsCount: 0,
        triggersCount: 0
    },
    {
        slug: 'notion',
        name: 'Notion',
        categories: [
            'knowledge'
        ],
        authSchemes: [
            'oauth2'
        ],
        toolsCount: 0,
        triggersCount: 0
    },
    {
        slug: 'github',
        name: 'GitHub',
        categories: [
            'engineering'
        ],
        authSchemes: [
            'oauth2'
        ],
        toolsCount: 0,
        triggersCount: 0
    },
    {
        slug: 'linear',
        name: 'Linear',
        categories: [
            'engineering'
        ],
        authSchemes: [
            'oauth2'
        ],
        toolsCount: 0,
        triggersCount: 0
    },
    {
        slug: 'jira',
        name: 'Jira',
        categories: [
            'engineering'
        ],
        authSchemes: [
            'oauth2'
        ],
        toolsCount: 0,
        triggersCount: 0
    },
    {
        slug: 'vercel',
        name: 'Vercel',
        categories: [
            'deployment'
        ],
        authSchemes: [
            'oauth2'
        ],
        toolsCount: 0,
        triggersCount: 0
    },
    {
        slug: 'netlify',
        name: 'Netlify',
        categories: [
            'deployment'
        ],
        authSchemes: [
            'oauth2'
        ],
        toolsCount: 0,
        triggersCount: 0
    },
    {
        slug: 'figma',
        name: 'Figma',
        categories: [
            'design'
        ],
        authSchemes: [
            'oauth2'
        ],
        toolsCount: 0,
        triggersCount: 0
    },
    {
        slug: 'asana',
        name: 'Asana',
        categories: [
            'operations'
        ],
        authSchemes: [
            'oauth2'
        ],
        toolsCount: 0,
        triggersCount: 0
    },
    {
        slug: 'clickup',
        name: 'ClickUp',
        categories: [
            'operations'
        ],
        authSchemes: [
            'oauth2'
        ],
        toolsCount: 0,
        triggersCount: 0
    },
    {
        slug: 'microsoft_teams',
        name: 'Microsoft Teams',
        categories: [
            'communication'
        ],
        authSchemes: [
            'oauth2'
        ],
        toolsCount: 0,
        triggersCount: 0
    },
    {
        slug: 'google_drive',
        name: 'Google Drive',
        categories: [
            'workspace'
        ],
        authSchemes: [
            'oauth2'
        ],
        toolsCount: 0,
        triggersCount: 0
    },
    {
        slug: 'google_sheets',
        name: 'Google Sheets',
        categories: [
            'workspace'
        ],
        authSchemes: [
            'oauth2'
        ],
        toolsCount: 0,
        triggersCount: 0
    },
    {
        slug: 'google_calendar',
        name: 'Google Calendar',
        categories: [
            'scheduling'
        ],
        authSchemes: [
            'oauth2'
        ],
        toolsCount: 0,
        triggersCount: 0
    },
    {
        slug: 'supabase',
        name: 'Supabase',
        categories: [
            'database'
        ],
        authSchemes: [
            'oauth2'
        ],
        toolsCount: 0,
        triggersCount: 0
    },
    {
        slug: 'shopify',
        name: 'Shopify',
        categories: [
            'commerce'
        ],
        authSchemes: [
            'oauth2'
        ],
        toolsCount: 0,
        triggersCount: 0
    },
    {
        slug: 'bamboohr',
        name: 'BambooHR',
        categories: [
            'hr'
        ],
        authSchemes: [
            'oauth2'
        ],
        toolsCount: 0,
        triggersCount: 0
    },
    {
        slug: 'ashby',
        name: 'Ashby',
        categories: [
            'hr'
        ],
        authSchemes: [
            'oauth2'
        ],
        toolsCount: 0,
        triggersCount: 0
    },
    {
        slug: 'quickbooks',
        name: 'QuickBooks',
        categories: [
            'finance'
        ],
        authSchemes: [
            'oauth2'
        ],
        toolsCount: 0,
        triggersCount: 0
    },
    {
        slug: 'xero',
        name: 'Xero',
        categories: [
            'finance'
        ],
        authSchemes: [
            'oauth2'
        ],
        toolsCount: 0,
        triggersCount: 0
    },
    {
        slug: 'airtable',
        name: 'Airtable',
        categories: [
            'operations'
        ],
        authSchemes: [
            'oauth2'
        ],
        toolsCount: 0,
        triggersCount: 0
    },
    {
        slug: 'shippo',
        name: 'Shippo',
        categories: [
            'logistics'
        ],
        authSchemes: [
            'oauth2'
        ],
        toolsCount: 0,
        triggersCount: 0
    },
    {
        slug: 'easypost',
        name: 'EasyPost',
        categories: [
            'logistics'
        ],
        authSchemes: [
            'oauth2'
        ],
        toolsCount: 0,
        triggersCount: 0
    },
    {
        slug: 'cloudbeds',
        name: 'Cloudbeds',
        categories: [
            'hospitality'
        ],
        authSchemes: [
            'oauth2'
        ],
        toolsCount: 0,
        triggersCount: 0
    },
    {
        slug: 'calendly',
        name: 'Calendly',
        categories: [
            'scheduling'
        ],
        authSchemes: [
            'oauth2'
        ],
        toolsCount: 0,
        triggersCount: 0
    },
    {
        slug: 'stripe',
        name: 'Stripe',
        categories: [
            'payments'
        ],
        authSchemes: [
            'oauth2'
        ],
        toolsCount: 0,
        triggersCount: 0
    },
    {
        slug: 'instagram',
        name: 'Instagram',
        categories: [
            'social'
        ],
        authSchemes: [
            'oauth2'
        ],
        toolsCount: 0,
        triggersCount: 0
    },
    {
        slug: 'x',
        name: 'X (Twitter)',
        categories: [
            'social'
        ],
        authSchemes: [
            'oauth2'
        ],
        toolsCount: 0,
        triggersCount: 0
    }
];
const connections = new Map();
const customApiKeys = new Map();
let persistenceAdapter;
function strictRuntime() {
    return process.env.AI_OFFICE_ENFORCE_REAL_MODE === 'true';
}
function errorMessage(error) {
    return error instanceof Error ? error.message : String(error);
}
function requirePersistenceAdapter() {
    if (!persistenceAdapter && strictRuntime()) {
        throw new Error('Integrations persistence adapter is required for production runtime');
    }
    return persistenceAdapter;
}
function nowIso() {
    return new Date().toISOString();
}
function scopeKey(scope) {
    return `${scope.tenantId}:${scope.workspaceId}`;
}
function connectionKey(scope, connectionId) {
    return `${scopeKey(scope)}:${connectionId}`;
}
function customKey(scope, integrationSlug) {
    return `${scopeKey(scope)}:${integrationSlug}`;
}
function maskApiKey(input) {
    if (input.length <= 8) {
        return '*'.repeat(Math.max(4, input.length));
    }
    return `${input.slice(0, 4)}${'*'.repeat(Math.max(4, input.length - 8))}${input.slice(-4)}`;
}
function keyRef(scope, integrationSlug, apiKey) {
    const digest = (0, __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$crypto__$5b$external$5d$__$28$node$3a$crypto$2c$__cjs$29$__["createHash"])('sha256').update(apiKey).digest('hex');
    return `vault://tenant/${scope.tenantId}/workspace/${scope.workspaceId}/${integrationSlug}/${digest.slice(0, 16)}`;
}
function integrationHealth(record) {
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
function integrationSummary(record) {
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
async function persistConnection(record) {
    const adapter = requirePersistenceAdapter();
    if (!adapter) {
        return;
    }
    await adapter.upsertConnection(record);
}
async function persistCustomApiKey(record) {
    const adapter = requirePersistenceAdapter();
    if (!adapter) {
        return;
    }
    await adapter.upsertCustomApiKey(record);
}
async function syncConnectionsUsage(scope) {
    const currentConnections = await listConnections(scope);
    const activeConnections = currentConnections.filter((record)=>record.status === 'ACTIVE' || record.status === 'INITIATED').length;
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$operations$2d$finance$2d$engine$2f$saas$2d$billing$2d$core$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["setConnectionsActive"])({
        tenantId: scope.tenantId,
        workspaceId: scope.workspaceId,
        activeConnections,
        source: 'integrations-core',
        note: 'Connected toolkit gauge synchronized',
        meterToStripe: true
    });
}
function setIntegrationsPersistenceAdapter(adapter) {
    persistenceAdapter = adapter;
}
async function listAvailableToolkits(limit = 100) {
    let fromComposio = [];
    try {
        fromComposio = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$composio$2d$integration$2f$src$2f$connection$2d$manager$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["listAvailableToolkits"])(limit);
    } catch (error) {
        console.warn(`[integrations-core] toolkit discovery degraded; using curated toolkit catalog: ${errorMessage(error)}`);
    }
    const merged = new Map();
    for (const toolkit of POPULAR_TOOLKITS){
        merged.set(toolkit.slug, toolkit);
    }
    for (const toolkit of fromComposio){
        merged.set(toolkit.slug, {
            ...merged.get(toolkit.slug),
            ...toolkit
        });
    }
    return Array.from(merged.values());
}
async function initiateConnect(input) {
    const scope = {
        tenantId: input.tenantId,
        workspaceId: input.workspaceId
    };
    const initiated = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$composio$2d$integration$2f$src$2f$connection$2d$manager$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["initiateToolkitConnection"])({
        tenantId: input.tenantId,
        workspaceId: input.workspaceId,
        toolkitSlug: input.toolkitSlug,
        callbackUrl: input.callbackUrl,
        authConfigId: input.authConfigId
    });
    const timestamp = nowIso();
    const record = {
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
    await syncConnectionsUsage(scope).catch(()=>{
    // never block integration onboarding because of billing sync failures
    });
    return record;
}
async function handleCallback(input) {
    const scope = {
        tenantId: input.tenantId,
        workspaceId: input.workspaceId
    };
    const existing = connections.get(connectionKey(scope, input.connectionId));
    const fromComposio = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$composio$2d$integration$2f$src$2f$connection$2d$manager$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getConnectionById"])({
        tenantId: input.tenantId,
        workspaceId: input.workspaceId,
        connectionId: input.connectionId
    });
    const resolved = {
        ...fromComposio,
        toolkitSlug: input.toolkitSlug ?? fromComposio.toolkitSlug,
        status: input.status === 'success' ? 'ACTIVE' : input.status === 'failed' ? 'FAILED' : fromComposio.status,
        scopes: existing?.scopes ?? [],
        updatedAt: nowIso(),
        connectedAt: existing?.connectedAt ?? fromComposio.connectedAt
    };
    connections.set(connectionKey(scope, resolved.connectionId), resolved);
    await persistConnection(resolved);
    await syncConnectionsUsage(scope).catch(()=>{
    // never block callback handling because of billing sync failures
    });
    return resolved;
}
async function listConnections(scope) {
    const adapter = requirePersistenceAdapter();
    let providerError;
    try {
        const providerConnections = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$composio$2d$integration$2f$src$2f$connection$2d$manager$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["listTenantConnections"])(scope);
        for (const record of providerConnections){
            const merged = {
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
        console.warn(`[integrations-core] provider connection sync degraded for ${scope.tenantId}/${scope.workspaceId}: ${errorMessage(error)}`);
    }
    if (adapter) {
        const persisted = await adapter.listConnections(scope);
        if (persisted.length > 0 || providerError) {
            return persisted.filter((record)=>record.status !== 'DISCONNECTED');
        }
    }
    return Array.from(connections.values()).filter((record)=>record.tenantId === scope.tenantId && record.workspaceId === scope.workspaceId && record.status !== 'DISCONNECTED');
}
async function connectedAppsOverview(scope) {
    const [toolkits, activeConnections] = await Promise.all([
        listAvailableToolkits(120),
        listConnections(scope)
    ]);
    const scopedAllConnections = Array.from(connections.values()).filter((record)=>record.tenantId === scope.tenantId && record.workspaceId === scope.workspaceId);
    const connectionByToolkit = new Map();
    for (const record of [
        ...scopedAllConnections,
        ...activeConnections
    ]){
        const existing = connectionByToolkit.get(record.toolkitSlug);
        if (!existing) {
            connectionByToolkit.set(record.toolkitSlug, record);
            continue;
        }
        if (Date.parse(record.updatedAt) > Date.parse(existing.updatedAt)) {
            connectionByToolkit.set(record.toolkitSlug, record);
        }
    }
    return toolkits.map((toolkit)=>{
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
async function reconnectConnection(input) {
    const scope = {
        tenantId: input.tenantId,
        workspaceId: input.workspaceId
    };
    let toolkitSlug = input.toolkitSlug;
    if (!toolkitSlug && input.connectionId) {
        const existing = Array.from(connections.values()).find((record)=>record.tenantId === scope.tenantId && record.workspaceId === scope.workspaceId && record.connectionId === input.connectionId);
        toolkitSlug = existing?.toolkitSlug;
    }
    if (!toolkitSlug) {
        throw new Error('toolkitSlug or connectionId is required for reconnect');
    }
    const existingActive = Array.from(connections.values()).filter((record)=>record.tenantId === scope.tenantId && record.workspaceId === scope.workspaceId && record.toolkitSlug === toolkitSlug && record.status !== 'DISCONNECTED');
    for (const record of existingActive){
        const disconnectedRecord = {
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
async function connectedToolkitSlugs(scope) {
    const current = await listConnections(scope);
    return current.filter((record)=>record.status === 'ACTIVE' || record.status === 'INITIATED').map((record)=>record.toolkitSlug);
}
async function disconnect(input) {
    const scope = {
        tenantId: input.tenantId,
        workspaceId: input.workspaceId
    };
    await (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$composio$2d$integration$2f$src$2f$connection$2d$manager$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["disconnectTenantConnection"])(input.connectionId);
    const existing = connections.get(connectionKey(scope, input.connectionId));
    if (existing) {
        const updated = {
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
    await syncConnectionsUsage(scope).catch(()=>{
    // never block disconnection because of billing sync failures
    });
    return true;
}
async function upsertCustomApiKey(input) {
    const scope = {
        tenantId: input.tenantId,
        workspaceId: input.workspaceId
    };
    const existing = customApiKeys.get(customKey(scope, input.integrationSlug));
    const timestamp = nowIso();
    const record = {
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
async function listCustomApiKeys(scope) {
    const adapter = requirePersistenceAdapter();
    if (adapter) {
        const persisted = await adapter.listCustomApiKeys(scope);
        if (persisted.length > 0) {
            return persisted;
        }
    }
    return Array.from(customApiKeys.values()).filter((item)=>item.tenantId === scope.tenantId && item.workspaceId === scope.workspaceId);
}
async function revokeCustomApiKey(input) {
    const scope = {
        tenantId: input.tenantId,
        workspaceId: input.workspaceId
    };
    const key = customKey(scope, input.integrationSlug);
    const existing = customApiKeys.get(key);
    if (!existing) {
        return false;
    }
    const revoked = {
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
async function exportMcp(input) {
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$composio$2d$integration$2f$src$2f$connection$2d$manager$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["exportTenantMcpServer"])({
        tenantId: input.tenantId,
        workspaceId: input.workspaceId,
        toolkits: input.toolkits
    });
}
async function jobQueueMonitoring(scope) {
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$job$2d$queue$2f$src$2f$bullmq$2d$client$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getTenantQueueMonitoring"])(scope);
}
async function observabilitySloMonitoring(scope) {
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$observability$2d$plane$2f$src$2f$observability$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getSloSnapshot"])(scope);
}
function criticalToolkitSet() {
    const slugs = new Set();
    for (const record of Object.values(__TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$agent$2d$framework$2f$src$2f$toolkit$2d$criticality$2d$map$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["TOOLKIT_CRITICALITY"])){
        for (const [toolkitSlug, level] of Object.entries(record)){
            if (level === 'critical') {
                slugs.add(toolkitSlug);
            }
        }
    }
    return slugs;
}
async function fallbackComplianceSloMonitoring(scope) {
    const [slo, overview] = await Promise.all([
        observabilitySloMonitoring(scope),
        connectedAppsOverview(scope)
    ]);
    const criticalSlugs = criticalToolkitSet();
    const criticalApps = overview.filter((item)=>criticalSlugs.has(item.toolkitSlug) && item.connectionStatus !== 'DISCONNECTED');
    const healthyCritical = criticalApps.filter((item)=>item.health === 'healthy' && item.connectionStatus === 'ACTIVE');
    const nowMs = Date.now();
    const ongoingIncidentDurations = criticalApps.filter((item)=>item.health !== 'healthy' && Boolean(item.lastActionAt)).map((item)=>{
        const lastActionMs = Date.parse(item.lastActionAt);
        if (Number.isNaN(lastActionMs)) {
            return 0;
        }
        return Math.max(0, nowMs - lastActionMs);
    }).filter((duration)=>duration > 0);
    const recoveryTimeMinutes = ongoingIncidentDurations.length === 0 ? 0 : Number((ongoingIncidentDurations.reduce((sum, duration)=>sum + duration, 0) / ongoingIncidentDurations.length / 60_000).toFixed(3));
    const criticalConnectionUptimePct = criticalApps.length === 0 ? 100 : Number((healthyCritical.length / criticalApps.length * 100).toFixed(3));
    const targets = {
        fallbackRateMax: 0.1,
        recoveryTimeMaxMinutes: 30,
        criticalConnectionUptimeMinPct: 99
    };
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
            criticalConnectionUptime: criticalConnectionUptimePct >= targets.criticalConnectionUptimeMinPct ? 'pass' : 'fail'
        }
    };
}
}),
"[project]/services/intelligence-evolution-core/performance-evaluation/src/service.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "detectRegressions",
    ()=>detectRegressions,
    "evaluateEngines",
    ()=>evaluateEngines,
    "generateOptimizationRecommendations",
    ()=>generateOptimizationRecommendations,
    "portfolioScore",
    ()=>portfolioScore
]);
function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
}
function gradeForScore(score) {
    if (score >= 85) {
        return 'A';
    }
    if (score >= 70) {
        return 'B';
    }
    if (score >= 55) {
        return 'C';
    }
    return 'D';
}
function evaluateEngines(metrics) {
    return metrics.map((metric)=>{
        const reliabilityPenalty = clamp(metric.failureRatePct * 1.2, 0, 30);
        const compositeScore = clamp(Number((metric.kpiScore * 0.38 + metric.reliabilityScore * 0.32 + metric.costEfficiencyScore * 0.3 - reliabilityPenalty).toFixed(2)), 0, 100);
        const notes = [];
        if (metric.failureRatePct > 5) {
            notes.push('Failure rate above recommended operating threshold');
        }
        if (metric.costEfficiencyScore < 60) {
            notes.push('Cost efficiency below target');
        }
        if (metric.reliabilityScore < 75) {
            notes.push('Reliability below resilience benchmark');
        }
        return {
            engineId: metric.engineId,
            compositeScore,
            grade: gradeForScore(compositeScore),
            status: compositeScore >= 75 ? 'stable' : compositeScore >= 58 ? 'watch' : 'critical',
            notes
        };
    });
}
function detectRegressions(evaluations, previousScores, dropThreshold = 8) {
    return evaluations.map((evaluation)=>{
        const previousScore = previousScores[evaluation.engineId];
        if (typeof previousScore !== 'number') {
            return null;
        }
        const drop = Number((previousScore - evaluation.compositeScore).toFixed(2));
        if (drop < dropThreshold) {
            return null;
        }
        return {
            engineId: evaluation.engineId,
            previousScore,
            currentScore: evaluation.compositeScore,
            drop
        };
    }).filter((alert)=>alert !== null);
}
function generateOptimizationRecommendations(evaluations, regressions) {
    const regressionSet = new Set(regressions.map((item)=>item.engineId));
    const recommendations = [];
    for (const evaluation of evaluations){
        if (regressionSet.has(evaluation.engineId)) {
            recommendations.push({
                engineId: evaluation.engineId,
                action: 'workflow_refactor',
                rationale: 'Recent score regression indicates operational drift',
                expectedImpact: 12,
                priority: 'high'
            });
        }
        if (evaluation.status === 'critical') {
            recommendations.push({
                engineId: evaluation.engineId,
                action: 'model_upgrade',
                rationale: 'Engine is in critical state and needs stronger capability baseline',
                expectedImpact: 15,
                priority: 'high'
            });
            continue;
        }
        if (evaluation.status === 'watch') {
            recommendations.push({
                engineId: evaluation.engineId,
                action: 'prompt_update',
                rationale: 'Targeted prompt tuning can recover execution quality',
                expectedImpact: 8,
                priority: 'medium'
            });
            recommendations.push({
                engineId: evaluation.engineId,
                action: 'budget_rebalance',
                rationale: 'Budget tuning can improve efficiency for watch-state engines',
                expectedImpact: 6,
                priority: 'low'
            });
        }
    }
    return recommendations;
}
function portfolioScore(evaluations) {
    if (evaluations.length === 0) {
        return 0;
    }
    const avg = evaluations.reduce((sum, evaluation)=>sum + evaluation.compositeScore, 0) / evaluations.length;
    return Number(avg.toFixed(2));
}
}),
"[project]/services/executive-layer/executive-orchestrator/src/service.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "listEnterpriseAgentConfigs",
    ()=>listEnterpriseAgentConfigs,
    "registerEnterpriseAgents",
    ()=>registerEnterpriseAgents,
    "runEnterpriseAutonomyCycle",
    ()=>runEnterpriseAutonomyCycle,
    "runExecutiveCycle",
    ()=>runExecutiveCycle
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$agent$2d$framework$2f$src$2f$index$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/packages/agent-framework/src/index.ts [app-route] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$agent$2d$framework$2f$src$2f$agent$2d$registry$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/agent-framework/src/agent-registry.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$agent$2d$framework$2f$src$2f$composio$2d$tool$2d$provider$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/agent-framework/src/composio-tool-provider.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$agent$2d$framework$2f$src$2f$execution$2d$engine$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/agent-framework/src/execution-engine.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$agent$2d$framework$2f$src$2f$toolkit$2d$criticality$2d$map$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/agent-framework/src/toolkit-criticality-map.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$observability$2d$plane$2f$src$2f$index$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/packages/observability-plane/src/index.ts [app-route] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$observability$2d$plane$2f$src$2f$observability$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/observability-plane/src/observability.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$ai$2d$engineering$2d$core$2f$multi$2d$agent$2d$orchestrator$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/services/ai-engineering-core/multi-agent-orchestrator/src/service.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$budget$2d$governor$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/services/autonomy-control-layer/budget-governor/src/service.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$goal$2d$objective$2d$engine$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/services/autonomy-control-layer/goal-objective-engine/src/service.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$human$2d$oversight$2d$console$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/services/autonomy-control-layer/human-oversight-console/src/service.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$governance$2d$risk$2d$engine$2f$audit$2d$risk$2d$intelligence$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/services/governance-risk-engine/audit-risk-intelligence/src/service.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$integrations$2d$core$2f$src$2f$autonomy$2d$fallback$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/services/integrations-core/src/autonomy-fallback.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$integrations$2d$core$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/services/integrations-core/src/service.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$intelligence$2d$evolution$2d$core$2f$knowledge$2d$graph$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/services/intelligence-evolution-core/knowledge-graph/src/service.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$intelligence$2d$evolution$2d$core$2f$performance$2d$evaluation$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/services/intelligence-evolution-core/performance-evaluation/src/service.ts [app-route] (ecmascript)");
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
function enterpriseAgent(id, domain, autonomyLevel, capabilities, runCost, monthlyBudget, goalTarget, riskLevel, externalAction) {
    return {
        id,
        domain,
        autonomyLevel,
        capabilities,
        maxCostPerRun: Math.max(runCost * 2, 5_000),
        runCost,
        monthlyBudget,
        goalTarget,
        riskLevel,
        externalAction
    };
}
const ENTERPRISE_AGENT_CATALOG = [
    enterpriseAgent('executive-orchestrator', 'executive-layer', 4, [
        'strategy_orchestration',
        'allocation'
    ], 8_500, 280_000, 15, 'medium'),
    enterpriseAgent('universal-intelligence', 'executive-layer', 3, [
        'research',
        'consulting',
        'analysis'
    ], 5_000, 180_000, 12, 'low', {
        toolkits: [
            'notion'
        ],
        toolSlug: 'NOTION_CREATE_PAGE',
        payloadTemplate: {
            title: 'Universal intelligence cycle memo',
            content: 'Autonomous cycle knowledge memo'
        }
    }),
    enterpriseAgent('lead-intelligence', 'revenue-sales-engine', 3, [
        'lead_generation',
        'lead_scoring'
    ], 4_200, 220_000, 16, 'low', {
        toolkits: [
            'hubspot'
        ],
        toolSlug: 'HUBSPOT_CREATE_CONTACT',
        payloadTemplate: {
            source: 'autonomous-cycle'
        }
    }),
    enterpriseAgent('outreach-communication', 'revenue-sales-engine', 3, [
        'outreach_automation',
        'followups'
    ], 4_800, 260_000, 18, 'low', {
        toolkits: [
            'gmail'
        ],
        toolSlug: 'GMAIL_SEND_EMAIL',
        payloadTemplate: {
            subject: 'Autonomous outreach ping',
            body: 'This is an automated agent cycle verification message.'
        }
    }),
    enterpriseAgent('sales-execution', 'revenue-sales-engine', 3, [
        'crm_execution',
        'forecasting'
    ], 5_400, 300_000, 16, 'low', {
        toolkits: [
            'hubspot'
        ],
        toolSlug: 'HUBSPOT_CREATE_DEAL',
        payloadTemplate: {
            stage: 'qualified',
            source: 'autonomous-cycle'
        }
    }),
    enterpriseAgent('content-social', 'marketing-growth-engine', 3, [
        'content_generation',
        'social_distribution'
    ], 3_900, 180_000, 15, 'low', {
        toolkits: [
            'linkedin'
        ],
        toolSlug: 'LINKEDIN_CREATE_POST',
        payloadTemplate: {
            text: 'Autonomous content cycle validation post'
        }
    }),
    enterpriseAgent('paid-ads', 'marketing-growth-engine', 3, [
        'campaign_launch',
        'budget_optimization'
    ], 6_200, 400_000, 14, 'low', {
        toolkits: [
            'googleads'
        ],
        toolSlug: 'GOOGLEADS_CREATE_CAMPAIGN',
        payloadTemplate: {
            name: 'Autonomous Cycle Campaign',
            objective: 'lead_generation'
        }
    }),
    enterpriseAgent('seo-optimization', 'marketing-growth-engine', 3, [
        'seo_planning',
        'funnel_optimization'
    ], 3_200, 150_000, 12, 'low', {
        toolkits: [
            'notion'
        ],
        toolSlug: 'NOTION_CREATE_PAGE',
        payloadTemplate: {
            title: 'SEO cycle plan',
            content: 'Autonomous SEO keyword and funnel plan'
        }
    }),
    enterpriseAgent('fullstack-dev', 'product-development-engine', 3, [
        'product_delivery',
        'api_build'
    ], 7_200, 280_000, 12, 'medium'),
    enterpriseAgent('devops-reliability', 'product-development-engine', 3, [
        'deployment',
        'observability'
    ], 6_800, 240_000, 12, 'medium'),
    enterpriseAgent('performance-security', 'product-development-engine', 3, [
        'security_audit',
        'performance_optimization'
    ], 6_500, 220_000, 11, 'medium'),
    enterpriseAgent('design-ux', 'creative-brand-engine', 3, [
        'ux_research',
        'ui_design'
    ], 3_400, 140_000, 11, 'low'),
    enterpriseAgent('multimedia-creation', 'creative-brand-engine', 3, [
        'video_assets',
        'image_assets'
    ], 3_600, 150_000, 11, 'low'),
    enterpriseAgent('brand-identity', 'creative-brand-engine', 3, [
        'brand_system',
        'messaging'
    ], 3_300, 140_000, 10, 'low'),
    enterpriseAgent('ai-engineering', 'ai-engineering-core', 3, [
        'rag',
        'model_deployment'
    ], 7_000, 260_000, 12, 'medium'),
    enterpriseAgent('prompt-intelligence', 'ai-engineering-core', 3, [
        'prompt_optimization',
        'hallucination_control'
    ], 4_100, 170_000, 12, 'low', {
        toolkits: [
            'linear'
        ],
        toolSlug: 'LINEAR_CREATE_ISSUE',
        payloadTemplate: {
            title: 'Prompt optimization backlog item',
            description: 'Autonomous prompt-quality remediation task'
        }
    }),
    enterpriseAgent('multi-agent-orchestrator', 'ai-engineering-core', 4, [
        'agent_routing',
        'workflow_coordination'
    ], 6_000, 210_000, 14, 'medium'),
    enterpriseAgent('business-operations', 'operations-finance-engine', 3, [
        'sop_automation',
        'workflow_health'
    ], 3_200, 130_000, 10, 'low'),
    enterpriseAgent('finance-billing', 'operations-finance-engine', 2, [
        'invoice_ops',
        'cashflow_tracking'
    ], 3_500, 160_000, 10, 'low', {
        toolkits: [
            'stripe'
        ],
        toolSlug: 'STRIPE_CREATE_INVOICE',
        payloadTemplate: {
            amount: 1000,
            currency: 'USD'
        }
    }),
    enterpriseAgent('supply-chain', 'operations-finance-engine', 2, [
        'vendor_management',
        'inventory_forecast'
    ], 3_700, 150_000, 10, 'low'),
    enterpriseAgent('hr-talent', 'operations-finance-engine', 2, [
        'hiring_pipeline',
        'onboarding'
    ], 3_100, 140_000, 10, 'low'),
    enterpriseAgent('healthcare-operations', 'industry-adaptation-engine', 3, [
        'appointments',
        'preauth_workflow'
    ], 3_600, 150_000, 11, 'medium', {
        toolkits: [
            'google_calendar'
        ],
        toolSlug: 'GOOGLECALENDAR_CREATE_EVENT',
        payloadTemplate: {
            title: 'Autonomous patient workflow checkpoint',
            day: 'next_business_day'
        }
    }),
    enterpriseAgent('insurance-intelligence', 'industry-adaptation-engine', 3, [
        'underwriting',
        'claims_routing'
    ], 4_200, 170_000, 11, 'medium', {
        toolkits: [
            'asana'
        ],
        toolSlug: 'ASANA_CREATE_TASK',
        payloadTemplate: {
            title: 'Autonomous underwriting review',
            description: 'Claims and underwriting checkpoint task'
        }
    }),
    enterpriseAgent('trade-logistics', 'industry-adaptation-engine', 3, [
        'shipment_coordination',
        'rfq_matching'
    ], 4_100, 170_000, 11, 'medium'),
    enterpriseAgent('hospitality-management', 'industry-adaptation-engine', 3, [
        'reservations',
        'guest_revenue_ops'
    ], 3_500, 150_000, 10, 'low'),
    enterpriseAgent('compliance-legal', 'governance-risk-engine', 1, [
        'policy_review',
        'legal_advisory'
    ], 0, 110_000, 8, 'low'),
    enterpriseAgent('security-zero-trust', 'governance-risk-engine', 2, [
        'access_policy',
        'incident_triage'
    ], 4_800, 190_000, 10, 'medium'),
    enterpriseAgent('audit-risk-intelligence', 'governance-risk-engine', 2, [
        'risk_scoring',
        'audit_trail'
    ], 4_500, 180_000, 10, 'medium'),
    enterpriseAgent('infrastructure-management', 'infrastructure-core', 3, [
        'infrastructure_scaling',
        'backup_health'
    ], 5_400, 230_000, 12, 'medium'),
    enterpriseAgent('service-support', 'infrastructure-core', 3, [
        'ticket_routing',
        'sla_enforcement'
    ], 3_200, 140_000, 10, 'low'),
    enterpriseAgent('performance-evaluation', 'intelligence-evolution-core', 4, [
        'evaluation',
        'regression_detection'
    ], 3_000, 140_000, 12, 'low', {
        toolkits: [
            'google_sheets'
        ],
        toolSlug: 'GOOGLESHEETS_UPDATE_ROW',
        payloadTemplate: {
            rowKey: 'performance-evaluation-cycle',
            values: {
                source: 'autonomous-cycle'
            }
        }
    }),
    enterpriseAgent('knowledge-graph', 'intelligence-evolution-core', 3, [
        'knowledge_persistence',
        'timeline_trace'
    ], 3_200, 150_000, 11, 'low'),
    enterpriseAgent('reputation-monitoring', 'intelligence-evolution-core', 3, [
        'market_signal_tracking',
        'brand_monitoring'
    ], 3_500, 160_000, 11, 'low', {
        toolkits: [
            'slack'
        ],
        toolSlug: 'SLACK_SEND_MESSAGE',
        payloadTemplate: {
            message: 'Autonomous reputation monitoring checkpoint'
        }
    }),
    enterpriseAgent('simulation-war-engine', 'intelligence-evolution-core', 3, [
        'scenario_simulation',
        'counterfactual_planning'
    ], 4_300, 180_000, 11, 'medium', {
        toolkits: [
            'notion'
        ],
        toolSlug: 'NOTION_CREATE_PAGE',
        payloadTemplate: {
            title: 'Scenario simulation output',
            content: 'Autonomous simulation cycle result'
        }
    }),
    enterpriseAgent('autonomous-research', 'intelligence-evolution-core', 3, [
        'capability_research',
        'gap_detection'
    ], 4_200, 170_000, 11, 'low', {
        toolkits: [
            'linear'
        ],
        toolSlug: 'LINEAR_CREATE_ISSUE',
        payloadTemplate: {
            title: 'Autonomous research experiment',
            description: 'Generated by enterprise autonomy cycle'
        }
    }),
    enterpriseAgent('goal-objective-engine', 'autonomy-control-layer', 3, [
        'goal_tracking',
        'kpi_evaluation'
    ], 2_800, 130_000, 10, 'low', {
        toolkits: [
            'notion'
        ],
        toolSlug: 'NOTION_CREATE_PAGE',
        payloadTemplate: {
            title: 'Goal tracking checkpoint',
            content: 'Autonomous goal state update'
        }
    }),
    enterpriseAgent('budget-governor', 'autonomy-control-layer', 2, [
        'budget_guardrails',
        'spend_control'
    ], 2_600, 120_000, 10, 'low', {
        toolkits: [
            'google_sheets'
        ],
        toolSlug: 'GOOGLESHEETS_UPDATE_ROW',
        payloadTemplate: {
            rowKey: 'budget-governor-cycle',
            values: {
                source: 'autonomous-cycle'
            }
        }
    }),
    enterpriseAgent('human-oversight-console', 'autonomy-control-layer', 1, [
        'manual_override',
        'approval_control'
    ], 0, 120_000, 8, 'low')
];
const previousScoresByScope = new Map();
function nowIso() {
    return new Date().toISOString();
}
function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
}
function deterministic(seed, min, max) {
    let sum = 0;
    for(let index = 0; index < seed.length; index += 1){
        sum += seed.charCodeAt(index) * (index + 1);
    }
    if (max <= min) {
        return min;
    }
    return min + sum % (max - min + 1);
}
function scopeKey(input) {
    return `${input.tenantId}:${input.workspaceId}`;
}
function hasRequiredToolkits(connected, required, agentId, scope) {
    if (required.length === 0) {
        return true;
    }
    const criticalRequired = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$agent$2d$framework$2f$src$2f$toolkit$2d$criticality$2d$map$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["toolkitsAtOrAboveCriticality"])({
        agentId,
        toolkits: required,
        minimumLevel: 'high',
        tenantId: scope.tenantId,
        workspaceId: scope.workspaceId
    });
    const requiredForRun = criticalRequired.length > 0 ? criticalRequired : required;
    return requiredForRun.every((toolkit)=>connected.has(toolkit));
}
function listEnterpriseAgentConfigs() {
    return ENTERPRISE_AGENT_CATALOG.map((config)=>({
            ...config,
            capabilities: [
                ...config.capabilities
            ],
            externalAction: config.externalAction ? {
                ...config.externalAction,
                toolkits: [
                    ...config.externalAction.toolkits
                ],
                payloadTemplate: {
                    ...config.externalAction.payloadTemplate
                }
            } : undefined
        }));
}
function registerEnterpriseAgents(scope) {
    const profiles = [];
    for (const config of ENTERPRISE_AGENT_CATALOG){
        const existing = __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$agent$2d$framework$2f$src$2f$agent$2d$registry$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["agentRegistry"].get(config.id, scope);
        if (existing) {
            profiles.push(existing);
            continue;
        }
        profiles.push(__TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$agent$2d$framework$2f$src$2f$agent$2d$registry$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["agentRegistry"].register({
            id: config.id,
            domain: config.domain,
            autonomyLevel: config.autonomyLevel,
            capabilities: [
                ...config.capabilities
            ],
            maxCostPerRun: config.maxCostPerRun,
            enabled: true,
            tenantId: scope.tenantId,
            workspaceId: scope.workspaceId
        }));
    }
    return profiles;
}
async function recordOutcomeBundle(input) {
    const decision = (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$intelligence$2d$evolution$2d$core$2f$knowledge$2d$graph$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["recordDecision"])({
        objectiveId: input.objectiveId,
        engineId: input.agentId,
        tenantId: input.tenantId,
        workspaceId: input.workspaceId,
        agentId: input.agentId,
        summary: input.summary,
        estimatedCost: input.estimatedCost
    });
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$intelligence$2d$evolution$2d$core$2f$knowledge$2d$graph$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["recordOutcome"])({
        decisionId: decision.id,
        objectiveId: input.objectiveId,
        tenantId: input.tenantId,
        workspaceId: input.workspaceId,
        agentId: input.agentId,
        success: input.success,
        kpiDelta: input.kpiDelta,
        note: input.note
    });
    if (input.relation) {
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$intelligence$2d$evolution$2d$core$2f$knowledge$2d$graph$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["linkEntities"])(input.objectiveId, decision.id, input.relation, {
            tenantId: input.tenantId,
            workspaceId: input.workspaceId,
            agentId: input.agentId
        });
    }
    await (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$governance$2d$risk$2d$engine$2f$audit$2d$risk$2d$intelligence$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["recordAuditEvent"])({
        objectiveId: input.objectiveId,
        engineId: input.agentId,
        tenantId: input.tenantId,
        workspaceId: input.workspaceId,
        agentId: input.agentId,
        action: input.note,
        status: input.riskStatus,
        riskImpact: input.riskImpact
    });
}
async function runEnterpriseAutonomyCycle(input) {
    await (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$observability$2d$plane$2f$src$2f$observability$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["initializeObservability"])({
        serviceName: 'executive-orchestrator'
    });
    const startedAt = nowIso();
    const cycleStartedAtMs = Date.now();
    const scope = {
        tenantId: input.tenantId,
        workspaceId: input.workspaceId
    };
    const cycleSpan = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$observability$2d$plane$2f$src$2f$observability$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["startTelemetrySpan"])('autonomy.cycle.run', {
        tenantId: scope.tenantId,
        workspaceId: scope.workspaceId,
        agentId: 'executive-orchestrator',
        actionType: 'enterprise_autonomy_cycle',
        executionMode: 'real'
    });
    try {
        registerEnterpriseAgents(scope);
        const connected = new Set(input.connectedToolkits ?? await (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$integrations$2d$core$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["connectedToolkitSlugs"])(scope).catch(()=>[]));
        const results = [];
        const toolProvider = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$agent$2d$framework$2f$src$2f$composio$2d$tool$2d$provider$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["createComposioToolProvider"])();
        for (const config of ENTERPRISE_AGENT_CATALOG){
            const profile = __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$agent$2d$framework$2f$src$2f$agent$2d$registry$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["agentRegistry"].get(config.id, scope);
            if (!profile) {
                continue;
            }
            const objectiveId = `${scope.tenantId}:${scope.workspaceId}:${config.id}:${Date.now()}`;
            const goal = (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$goal$2d$objective$2d$engine$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["createGoal"])({
                title: `Autonomous cycle objective for ${config.id}`,
                ownerEngineId: config.id,
                tenantId: scope.tenantId,
                workspaceId: scope.workspaceId,
                agentId: config.id,
                comparator: 'gte',
                targetValue: config.goalTarget,
                budgetCeiling: config.monthlyBudget,
                escalationThresholdPct: 0.55
            });
            if (!(0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$budget$2d$governor$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getBudgetState"])(config.id, {
                ...scope,
                agentId: config.id
            })) {
                (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$budget$2d$governor$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["configureBudget"])({
                    engineId: config.id,
                    tenantId: scope.tenantId,
                    workspaceId: scope.workspaceId,
                    agentId: config.id,
                    monthlyCeiling: config.monthlyBudget,
                    currency: 'INR'
                });
            }
            const requiredToolkits = config.externalAction?.toolkits ?? [];
            const throttleDecision = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$observability$2d$plane$2f$src$2f$observability$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["shouldPauseNonCriticalAgent"])({
                tenantId: scope.tenantId,
                workspaceId: scope.workspaceId,
                agentId: config.id,
                isCriticalAgent: (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$agent$2d$framework$2f$src$2f$toolkit$2d$criticality$2d$map$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["isAgentCritical"])(config.id, {
                    tenantId: scope.tenantId,
                    workspaceId: scope.workspaceId
                })
            });
            if (throttleDecision.paused) {
                (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$goal$2d$objective$2d$engine$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["markGoalAtRisk"])(goal.id, {
                    tenantId: scope.tenantId,
                    workspaceId: scope.workspaceId,
                    agentId: config.id
                });
                const updated = (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$goal$2d$objective$2d$engine$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["recordGoalKpi"])(goal.id, 0, {
                    tenantId: scope.tenantId,
                    workspaceId: scope.workspaceId,
                    agentId: config.id
                });
                await recordOutcomeBundle({
                    tenantId: scope.tenantId,
                    workspaceId: scope.workspaceId,
                    agentId: config.id,
                    objectiveId,
                    summary: throttleDecision.reason,
                    estimatedCost: 0,
                    success: false,
                    kpiDelta: 0,
                    note: 'observability_auto_throttle_paused',
                    riskStatus: 'warning',
                    riskImpact: 18,
                    relation: 'blocked_decision'
                });
                results.push({
                    agentId: config.id,
                    objectiveId,
                    status: 'blocked',
                    reason: throttleDecision.reason,
                    spendCommitted: 0,
                    goalKpiValue: updated?.currentValue ?? 0,
                    requiredToolkits,
                    usedExternalAction: false
                });
                continue;
            }
            if (!input.disableExternalActions && requiredToolkits.length > 0) {
                const connectionHealth = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$integrations$2d$core$2f$src$2f$autonomy$2d$fallback$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["checkCriticalToolkitHealth"])({
                    context: {
                        tenantId: scope.tenantId,
                        workspaceId: scope.workspaceId,
                        objectiveId,
                        engineId: config.id
                    },
                    toolkits: requiredToolkits
                });
                if (connectionHealth.mode === 'paused') {
                    const updated = (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$goal$2d$objective$2d$engine$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["recordGoalKpi"])(goal.id, 0, {
                        tenantId: scope.tenantId,
                        workspaceId: scope.workspaceId,
                        agentId: config.id
                    });
                    await recordOutcomeBundle({
                        tenantId: scope.tenantId,
                        workspaceId: scope.workspaceId,
                        agentId: config.id,
                        objectiveId,
                        summary: `Connection health paused execution: ${connectionHealth.reason}`,
                        estimatedCost: 0,
                        success: false,
                        kpiDelta: 0,
                        note: 'connection_health_paused',
                        riskStatus: 'failure',
                        riskImpact: 21,
                        relation: 'blocked_decision'
                    });
                    results.push({
                        agentId: config.id,
                        objectiveId,
                        status: 'blocked',
                        reason: connectionHealth.reason,
                        spendCommitted: 0,
                        goalKpiValue: updated?.currentValue ?? 0,
                        requiredToolkits,
                        usedExternalAction: false
                    });
                    continue;
                }
            }
            if (config.autonomyLevel === 1) {
                const kpiDelta = deterministic(`${objectiveId}:advisory`, 1, 3);
                const updated = (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$goal$2d$objective$2d$engine$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["recordGoalKpi"])(goal.id, kpiDelta, {
                    tenantId: scope.tenantId,
                    workspaceId: scope.workspaceId,
                    agentId: config.id
                });
                await recordOutcomeBundle({
                    tenantId: scope.tenantId,
                    workspaceId: scope.workspaceId,
                    agentId: config.id,
                    objectiveId,
                    summary: 'Advisory-only autonomy level produced recommendation output',
                    estimatedCost: 0,
                    success: true,
                    kpiDelta,
                    note: 'advisory_recommendation',
                    riskStatus: 'success',
                    riskImpact: 2,
                    relation: 'advisory_decision'
                });
                results.push({
                    agentId: config.id,
                    objectiveId,
                    status: 'advisory',
                    reason: 'Autonomy level 1 generated advisory output',
                    spendCommitted: 0,
                    goalKpiValue: updated?.currentValue ?? kpiDelta,
                    requiredToolkits,
                    usedExternalAction: false
                });
                continue;
            }
            const guard = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$agent$2d$framework$2f$src$2f$execution$2d$engine$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["evaluateExecutionGuards"])({
                agent: profile,
                estimatedCost: config.runCost,
                requiresGoalMutation: false,
                requiresBudgetReallocation: false,
                oversightLocked: false,
                externalActionsRequired: Boolean(config.externalAction) && !input.disableExternalActions,
                connectedToolkits: Array.from(connected),
                tokenState: input.tokenState,
                concurrencyState: input.concurrencyState
            });
            if (!guard.allowed) {
                const fallbackExternalMiss = Boolean(config.externalAction) && guard.reason.includes('Missing required toolkits');
                if (fallbackExternalMiss) {
                    const fallbackPersistence = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$integrations$2d$core$2f$src$2f$autonomy$2d$fallback$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["resolveBlockedActionWithPersistentFallback"])({
                        context: {
                            tenantId: scope.tenantId,
                            workspaceId: scope.workspaceId,
                            objectiveId,
                            engineId: config.id
                        },
                        actionType: 'external_action_guard',
                        toolkitSlug: requiredToolkits[0] ?? 'unknown',
                        toolSlug: config.externalAction?.toolSlug ?? 'unknown',
                        blockReason: guard.reason,
                        blockCode: 'missing_toolkit_guard'
                    });
                    const fallbackCost = Math.max(0, Math.floor(config.runCost * 0.45));
                    const fallbackBudget = (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$budget$2d$governor$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["checkBudget"])(config.id, fallbackCost, {
                        ...scope,
                        agentId: config.id
                    });
                    if (fallbackBudget.allowed && fallbackCost > 0) {
                        (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$budget$2d$governor$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["commitSpend"])({
                            engineId: config.id,
                            tenantId: scope.tenantId,
                            workspaceId: scope.workspaceId,
                            agentId: config.id,
                            amount: fallbackCost,
                            objectiveId,
                            note: 'Degraded internal execution due to missing toolkit'
                        });
                    }
                    const kpiDelta = deterministic(`${objectiveId}:degraded`, 1, 4);
                    const updated = (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$goal$2d$objective$2d$engine$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["recordGoalKpi"])(goal.id, kpiDelta, {
                        tenantId: scope.tenantId,
                        workspaceId: scope.workspaceId,
                        agentId: config.id
                    });
                    await recordOutcomeBundle({
                        tenantId: scope.tenantId,
                        workspaceId: scope.workspaceId,
                        agentId: config.id,
                        objectiveId,
                        summary: `Ran degraded internal mode due to blocked external action: ${fallbackPersistence.reason}`,
                        estimatedCost: fallbackCost,
                        success: fallbackPersistence.successful,
                        kpiDelta,
                        note: 'degraded_internal_mode',
                        riskStatus: 'warning',
                        riskImpact: 11,
                        relation: 'degraded_decision'
                    });
                    results.push({
                        agentId: config.id,
                        objectiveId,
                        status: 'degraded',
                        reason: guard.reason,
                        spendCommitted: fallbackBudget.allowed ? fallbackCost : 0,
                        goalKpiValue: updated?.currentValue ?? kpiDelta,
                        requiredToolkits,
                        usedExternalAction: fallbackPersistence.successful
                    });
                    continue;
                }
                const updated = (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$goal$2d$objective$2d$engine$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["recordGoalKpi"])(goal.id, 0, {
                    tenantId: scope.tenantId,
                    workspaceId: scope.workspaceId,
                    agentId: config.id
                });
                await recordOutcomeBundle({
                    tenantId: scope.tenantId,
                    workspaceId: scope.workspaceId,
                    agentId: config.id,
                    objectiveId,
                    summary: `Execution guard blocked run for ${config.id}`,
                    estimatedCost: 0,
                    success: false,
                    kpiDelta: 0,
                    note: 'guard_blocked',
                    riskStatus: 'failure',
                    riskImpact: 19,
                    relation: 'blocked_decision'
                });
                results.push({
                    agentId: config.id,
                    objectiveId,
                    status: 'blocked',
                    reason: guard.reason,
                    spendCommitted: 0,
                    goalKpiValue: updated?.currentValue ?? 0,
                    requiredToolkits,
                    usedExternalAction: false
                });
                continue;
            }
            const oversight = (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$human$2d$oversight$2d$console$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["evaluateOversight"])({
                engineId: config.id,
                objectiveId,
                action: `autonomous_cycle_${config.id}`,
                estimatedCost: config.runCost,
                riskLevel: config.riskLevel
            });
            if (!oversight.allowed) {
                await recordOutcomeBundle({
                    tenantId: scope.tenantId,
                    workspaceId: scope.workspaceId,
                    agentId: config.id,
                    objectiveId,
                    summary: 'Oversight gate blocked autonomous execution',
                    estimatedCost: 0,
                    success: false,
                    kpiDelta: 0,
                    note: 'oversight_blocked',
                    riskStatus: 'failure',
                    riskImpact: 17,
                    relation: 'blocked_decision'
                });
                results.push({
                    agentId: config.id,
                    objectiveId,
                    status: 'blocked',
                    reason: oversight.reason,
                    spendCommitted: 0,
                    goalKpiValue: 0,
                    requiredToolkits,
                    usedExternalAction: false
                });
                continue;
            }
            const budgetDecision = (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$budget$2d$governor$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["checkBudget"])(config.id, config.runCost, {
                ...scope,
                agentId: config.id
            });
            if (!budgetDecision.allowed) {
                await recordOutcomeBundle({
                    tenantId: scope.tenantId,
                    workspaceId: scope.workspaceId,
                    agentId: config.id,
                    objectiveId,
                    summary: 'Budget policy blocked autonomous run',
                    estimatedCost: 0,
                    success: false,
                    kpiDelta: 0,
                    note: 'budget_blocked',
                    riskStatus: 'failure',
                    riskImpact: 15,
                    relation: 'blocked_decision'
                });
                results.push({
                    agentId: config.id,
                    objectiveId,
                    status: 'blocked',
                    reason: budgetDecision.reason,
                    spendCommitted: 0,
                    goalKpiValue: 0,
                    requiredToolkits,
                    usedExternalAction: false
                });
                continue;
            }
            let spendCommitted = config.runCost;
            (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$budget$2d$governor$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["commitSpend"])({
                engineId: config.id,
                tenantId: scope.tenantId,
                workspaceId: scope.workspaceId,
                agentId: config.id,
                amount: config.runCost,
                objectiveId,
                note: 'Autonomous execution cycle'
            });
            let status = 'executed';
            let reason = 'Agent completed autonomous execution';
            let usedExternalAction = false;
            let kpiDelta = deterministic(`${objectiveId}:base`, 3, 7);
            if (!input.disableExternalActions && config.externalAction && hasRequiredToolkits(connected, config.externalAction.toolkits, config.id, scope)) {
                const external = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$agent$2d$framework$2f$src$2f$execution$2d$engine$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["executeExternalActionStep"])({
                    step: `external:${config.id}`,
                    guardInput: {
                        agent: profile,
                        estimatedCost: config.runCost,
                        requiresGoalMutation: false,
                        requiresBudgetReallocation: false,
                        oversightLocked: false,
                        externalActionsRequired: true,
                        connectedToolkits: Array.from(connected)
                    },
                    provider: toolProvider,
                    tenantId: scope.tenantId,
                    workspaceId: scope.workspaceId,
                    toolSlug: config.externalAction.toolSlug,
                    arguments: {
                        objectiveId,
                        agentId: config.id,
                        ...config.externalAction.payloadTemplate
                    },
                    toolkits: config.externalAction.toolkits
                });
                if (external.status === 'executed') {
                    usedExternalAction = true;
                    kpiDelta = deterministic(`${objectiveId}:external`, 6, 10);
                    reason = 'Agent executed autonomous cycle with external actions';
                } else {
                    status = 'degraded';
                    reason = external.reason;
                    kpiDelta = deterministic(`${objectiveId}:external-degraded`, 2, 5);
                }
            } else if (config.externalAction && !input.disableExternalActions) {
                const fallbackPersistence = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$integrations$2d$core$2f$src$2f$autonomy$2d$fallback$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["resolveBlockedActionWithPersistentFallback"])({
                    context: {
                        tenantId: scope.tenantId,
                        workspaceId: scope.workspaceId,
                        objectiveId,
                        engineId: config.id
                    },
                    actionType: 'external_action_missing_toolkit',
                    toolkitSlug: config.externalAction.toolkits[0] ?? 'unknown',
                    toolSlug: config.externalAction.toolSlug,
                    blockReason: 'External action not executed because required toolkit is not connected',
                    blockCode: 'missing_toolkit'
                });
                status = 'degraded';
                reason = fallbackPersistence.reason;
                usedExternalAction = fallbackPersistence.successful;
                kpiDelta = deterministic(`${objectiveId}:missing-toolkit`, 2, 4);
            }
            const updated = (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$goal$2d$objective$2d$engine$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["recordGoalKpi"])(goal.id, kpiDelta, {
                tenantId: scope.tenantId,
                workspaceId: scope.workspaceId,
                agentId: config.id
            });
            await recordOutcomeBundle({
                tenantId: scope.tenantId,
                workspaceId: scope.workspaceId,
                agentId: config.id,
                objectiveId,
                summary: reason,
                estimatedCost: spendCommitted,
                success: true,
                kpiDelta,
                note: status === 'degraded' ? 'executed_degraded' : 'executed',
                riskStatus: status === 'degraded' ? 'warning' : 'success',
                riskImpact: status === 'degraded' ? 9 : 4,
                relation: 'execution_decision'
            });
            results.push({
                agentId: config.id,
                objectiveId,
                status,
                reason,
                spendCommitted,
                goalKpiValue: updated?.currentValue ?? kpiDelta,
                requiredToolkits,
                usedExternalAction
            });
        }
        const metrics = results.map((result)=>{
            const config = ENTERPRISE_AGENT_CATALOG.find((item)=>item.id === result.agentId);
            const target = config?.goalTarget ?? 10;
            const budget = config?.monthlyBudget ?? 100_000;
            const kpiScore = clamp(Number((result.goalKpiValue / Math.max(target, 1) * 100).toFixed(2)), 0, 100);
            const reliabilityScore = result.status === 'blocked' ? 38 : result.status === 'degraded' ? 72 : result.status === 'advisory' ? 80 : 90;
            const efficiencyPenalty = clamp(Number((result.spendCommitted / Math.max(budget, 1) * 180).toFixed(2)), 0, 48);
            const costEfficiencyScore = clamp(100 - efficiencyPenalty, 35, 100);
            const failureRatePct = result.status === 'blocked' ? 12 : result.status === 'degraded' ? 6 : result.status === 'advisory' ? 2 : 1;
            return {
                engineId: result.agentId,
                kpiScore,
                reliabilityScore,
                costEfficiencyScore,
                failureRatePct
            };
        });
        const evaluations = (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$intelligence$2d$evolution$2d$core$2f$performance$2d$evaluation$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["evaluateEngines"])(metrics);
        const previousKey = scopeKey(scope);
        const previousScores = previousScoresByScope.get(previousKey) ?? {};
        const regressions = (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$intelligence$2d$evolution$2d$core$2f$performance$2d$evaluation$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["detectRegressions"])(evaluations, previousScores, 6);
        const recommendations = (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$intelligence$2d$evolution$2d$core$2f$performance$2d$evaluation$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["generateOptimizationRecommendations"])(evaluations, regressions);
        previousScoresByScope.set(previousKey, Object.fromEntries(evaluations.map((evaluation)=>[
                evaluation.engineId,
                evaluation.compositeScore
            ])));
        const finishedAt = nowIso();
        const executed = results.filter((result)=>result.status === 'executed').length;
        const advisory = results.filter((result)=>result.status === 'advisory').length;
        const degraded = results.filter((result)=>result.status === 'degraded').length;
        const blocked = results.filter((result)=>result.status === 'blocked').length;
        const realExternalActions = results.filter((result)=>result.usedExternalAction).length;
        const fallbackExternalActions = input.disableExternalActions ? 0 : results.filter((result)=>result.status === 'degraded' && result.requiredToolkits.length > 0 && !result.usedExternalAction).length;
        const totalSpend = Number(results.reduce((sum, result)=>sum + result.spendCommitted, 0).toFixed(2));
        const cycleResult = {
            tenantId: scope.tenantId,
            workspaceId: scope.workspaceId,
            startedAt,
            finishedAt,
            results,
            totals: {
                totalAgents: results.length,
                executed,
                advisory,
                degraded,
                blocked,
                totalSpend,
                connectedToolkits: Array.from(connected),
                realExternalActions,
                fallbackExternalActions
            },
            evaluations,
            regressions,
            recommendations,
            portfolioScore: (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$intelligence$2d$evolution$2d$core$2f$performance$2d$evaluation$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["portfolioScore"])(evaluations)
        };
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$observability$2d$plane$2f$src$2f$observability$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["recordCycleExecution"])({
            tenantId: scope.tenantId,
            workspaceId: scope.workspaceId,
            agentId: 'executive-orchestrator',
            objectiveId: `${scope.tenantId}:${scope.workspaceId}:enterprise_autonomy_cycle`,
            actionType: 'enterprise_autonomy_cycle',
            executionMode: fallbackExternalActions > 0 ? 'fallback' : 'real',
            durationMs: Date.now() - cycleStartedAtMs,
            costSpend: totalSpend,
            realActions: realExternalActions,
            fallbackActions: fallbackExternalActions,
            errors: blocked
        });
        cycleSpan.setStatus({
            code: 1
        });
        return cycleResult;
    } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        cycleSpan.recordException(error instanceof Error ? error : new Error(message));
        cycleSpan.setStatus({
            code: 2,
            message
        });
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$observability$2d$plane$2f$src$2f$observability$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["recordCycleExecution"])({
            tenantId: scope.tenantId,
            workspaceId: scope.workspaceId,
            agentId: 'executive-orchestrator',
            objectiveId: `${scope.tenantId}:${scope.workspaceId}:enterprise_autonomy_cycle`,
            actionType: 'enterprise_autonomy_cycle',
            executionMode: 'real',
            durationMs: Date.now() - cycleStartedAtMs,
            costSpend: 0,
            realActions: 0,
            fallbackActions: 0,
            errors: 1
        });
        throw error;
    } finally{
        cycleSpan.end();
    }
}
function runExecutiveCycle(input) {
    const goal = (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$goal$2d$objective$2d$engine$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["createGoal"])({
        title: input.title,
        ownerEngineId: input.ownerEngineId,
        comparator: input.comparator,
        targetValue: input.targetValue,
        budgetCeiling: input.budgetCeiling
    });
    if (!(0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$budget$2d$governor$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getBudgetState"])(input.ownerEngineId)) {
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$budget$2d$governor$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["configureBudget"])({
            engineId: input.ownerEngineId,
            monthlyCeiling: input.budgetCeiling,
            currency: 'INR'
        });
    }
    const orchestration = (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$ai$2d$engineering$2d$core$2f$multi$2d$agent$2d$orchestrator$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["orchestrateObjective"])({
        objectiveId: goal.id,
        objective: input.title,
        requiredCapability: input.requiredCapability,
        maxBudget: input.budgetCeiling,
        candidates: input.candidateAgents
    });
    if (orchestration.status === 'blocked' || !orchestration.selectedAgentId) {
        const blockedDecision = (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$intelligence$2d$evolution$2d$core$2f$knowledge$2d$graph$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["recordDecision"])({
            objectiveId: goal.id,
            engineId: 'executive-orchestrator',
            summary: `Routing blocked: ${orchestration.reason}`,
            estimatedCost: 0
        });
        (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$intelligence$2d$evolution$2d$core$2f$knowledge$2d$graph$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["recordOutcome"])({
            decisionId: blockedDecision.id,
            objectiveId: goal.id,
            success: false,
            kpiDelta: 0,
            note: orchestration.reason
        });
        return {
            objectiveId: goal.id,
            status: 'blocked',
            reason: orchestration.reason,
            spendCommitted: 0,
            resultingKpiValue: goal.currentValue
        };
    }
    const budgetDecision = (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$budget$2d$governor$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["checkBudget"])(input.ownerEngineId, orchestration.estimatedCost);
    if (!budgetDecision.allowed) {
        return {
            objectiveId: goal.id,
            status: 'blocked',
            selectedAgentId: orchestration.selectedAgentId,
            reason: budgetDecision.reason,
            spendCommitted: 0,
            resultingKpiValue: goal.currentValue
        };
    }
    const oversightDecision = (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$human$2d$oversight$2d$console$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["evaluateOversight"])({
        engineId: orchestration.selectedAgentId,
        objectiveId: goal.id,
        action: input.title,
        estimatedCost: orchestration.estimatedCost,
        riskLevel: input.riskLevel
    });
    if (!oversightDecision.allowed) {
        return {
            objectiveId: goal.id,
            status: 'blocked',
            selectedAgentId: orchestration.selectedAgentId,
            reason: oversightDecision.reason,
            spendCommitted: 0,
            resultingKpiValue: goal.currentValue
        };
    }
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$budget$2d$governor$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["commitSpend"])({
        engineId: input.ownerEngineId,
        amount: orchestration.estimatedCost,
        objectiveId: goal.id,
        note: `Routed to ${orchestration.selectedAgentId}`
    });
    const decision = (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$intelligence$2d$evolution$2d$core$2f$knowledge$2d$graph$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["recordDecision"])({
        objectiveId: goal.id,
        engineId: orchestration.selectedAgentId,
        summary: orchestration.reason,
        estimatedCost: orchestration.estimatedCost
    });
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$intelligence$2d$evolution$2d$core$2f$knowledge$2d$graph$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["linkEntities"])(goal.id, decision.id, 'goal_decision');
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$intelligence$2d$evolution$2d$core$2f$knowledge$2d$graph$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["recordOutcome"])({
        decisionId: decision.id,
        objectiveId: goal.id,
        success: true,
        kpiDelta: input.expectedKpiDelta,
        note: 'Objective routed and executed successfully'
    });
    const evaluatedGoal = (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$goal$2d$objective$2d$engine$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["recordGoalKpi"])(goal.id, goal.currentValue + input.expectedKpiDelta);
    return {
        objectiveId: goal.id,
        status: 'completed',
        selectedAgentId: orchestration.selectedAgentId,
        reason: 'Objective executed inside active budget and oversight guardrails',
        spendCommitted: orchestration.estimatedCost,
        resultingKpiValue: evaluatedGoal?.currentValue ?? goal.currentValue
    };
}
}),
"[project]/services/executive-layer/executive-orchestrator/src/controller.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "executiveController",
    ()=>executiveController
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$executive$2d$layer$2f$executive$2d$orchestrator$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/services/executive-layer/executive-orchestrator/src/service.ts [app-route] (ecmascript)");
;
const executiveController = {
    runExecutiveCycle: __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$executive$2d$layer$2f$executive$2d$orchestrator$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["runExecutiveCycle"],
    listEnterpriseAgentConfigs: __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$executive$2d$layer$2f$executive$2d$orchestrator$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["listEnterpriseAgentConfigs"],
    registerEnterpriseAgents: __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$executive$2d$layer$2f$executive$2d$orchestrator$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["registerEnterpriseAgents"],
    runEnterpriseAutonomyCycle: __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$executive$2d$layer$2f$executive$2d$orchestrator$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["runEnterpriseAutonomyCycle"]
};
}),
"[project]/apps/frontend/lib/backend/agent-catalog.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "findMarketplaceAgent",
    ()=>findMarketplaceAgent,
    "listMarketplaceAgentCatalog",
    ()=>listMarketplaceAgentCatalog
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$executive$2d$layer$2f$executive$2d$orchestrator$2f$src$2f$controller$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/services/executive-layer/executive-orchestrator/src/controller.ts [app-route] (ecmascript)");
;
const DOMAIN_TO_DEPARTMENT = {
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
function titleCaseFromId(id) {
    return id.split('-').map((part)=>part.length <= 2 ? part.toUpperCase() : `${part[0]?.toUpperCase()}${part.slice(1)}`).join(' ');
}
function resolveExecutionType(input) {
    if (input.domain === 'creative-brand-engine' || input.domain === 'product-development-engine') {
        return 'Browser';
    }
    if (input.toolkits.length > 0) {
        return 'Hybrid';
    }
    return 'API';
}
function buildDescription(capabilities) {
    const capabilitySummary = capabilities.slice(0, 3).join(', ');
    return `Autonomous service for ${capabilitySummary}${capabilities.length > 3 ? ' and related workflows' : ''}.`;
}
function buildCatalog() {
    return __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$executive$2d$layer$2f$executive$2d$orchestrator$2f$src$2f$controller$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["executiveController"].listEnterpriseAgentConfigs().map((item)=>{
        const toolkits = item.externalAction?.toolkits ?? [];
        return {
            id: item.id,
            name: titleCaseFromId(item.id),
            domain: item.domain,
            department: DOMAIN_TO_DEPARTMENT[item.domain] ?? 'Infrastructure Core',
            description: buildDescription(item.capabilities),
            autonomyLevel: item.autonomyLevel,
            capabilities: [
                ...item.capabilities
            ],
            executionType: resolveExecutionType({
                domain: item.domain,
                toolkits
            }),
            monthlyBudget: item.monthlyBudget,
            runCost: item.runCost,
            toolkits: [
                ...toolkits
            ]
        };
    });
}
let cachedCatalog;
function listMarketplaceAgentCatalog() {
    if (!cachedCatalog) {
        cachedCatalog = buildCatalog();
    }
    return cachedCatalog.map((agent)=>({
            ...agent,
            capabilities: [
                ...agent.capabilities
            ],
            toolkits: [
                ...agent.toolkits
            ]
        }));
}
function findMarketplaceAgent(agentId) {
    return listMarketplaceAgentCatalog().find((agent)=>agent.id === agentId);
}
}),
"[project]/packages/persistence-backplane/src/sql-client.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

return __turbopack_context__.a(async (__turbopack_handle_async_dependencies__, __turbopack_async_result__) => { try {

__turbopack_context__.s([
    "closeSharedPgPool",
    ()=>closeSharedPgPool,
    "getDatabaseUrlFromEnv",
    ()=>getDatabaseUrlFromEnv,
    "getSharedPgPool",
    ()=>getSharedPgPool,
    "getSharedSqlClient",
    ()=>getSharedSqlClient,
    "verifyDatabaseConnectivity",
    ()=>verifyDatabaseConnectivity
]);
var __TURBOPACK__imported__module__$5b$externals$5d2f$pg__$5b$external$5d$__$28$pg$2c$__esm_import$2c$__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$pg$40$8$2e$19$2e$0$2f$node_modules$2f$pg$29$__ = __turbopack_context__.i("[externals]/pg [external] (pg, esm_import, [project]/node_modules/.pnpm/pg@8.19.0/node_modules/pg)");
var __turbopack_async_dependencies__ = __turbopack_handle_async_dependencies__([
    __TURBOPACK__imported__module__$5b$externals$5d2f$pg__$5b$external$5d$__$28$pg$2c$__esm_import$2c$__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$pg$40$8$2e$19$2e$0$2f$node_modules$2f$pg$29$__
]);
[__TURBOPACK__imported__module__$5b$externals$5d2f$pg__$5b$external$5d$__$28$pg$2c$__esm_import$2c$__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$pg$40$8$2e$19$2e$0$2f$node_modules$2f$pg$29$__] = __turbopack_async_dependencies__.then ? (await __turbopack_async_dependencies__)() : __turbopack_async_dependencies__;
;
let sharedPool;
function nonEmptyEnv(value, name) {
    const normalized = value?.trim();
    if (!normalized) {
        throw new Error(`${name} is required for production runtime`);
    }
    return normalized;
}
function getDatabaseUrlFromEnv() {
    return nonEmptyEnv(process.env.DATABASE_URL, 'DATABASE_URL');
}
function readSslModeFromEnvOrUrl(databaseUrl) {
    const fromEnv = process.env.POSTGRES_SSLMODE?.trim() || process.env.PGSSLMODE?.trim();
    if (fromEnv) {
        return fromEnv.toLowerCase();
    }
    try {
        const parsed = new URL(databaseUrl);
        const fromUrl = parsed.searchParams.get('sslmode')?.trim();
        return (fromUrl ?? '').toLowerCase();
    } catch  {
        return '';
    }
}
function parseBoolean(value) {
    if (!value) {
        return undefined;
    }
    const normalized = value.trim().toLowerCase();
    if (normalized === 'true' || normalized === '1' || normalized === 'yes') {
        return true;
    }
    if (normalized === 'false' || normalized === '0' || normalized === 'no') {
        return false;
    }
    return undefined;
}
function resolveSslConfig(databaseUrl) {
    const explicitRejectUnauthorized = parseBoolean(process.env.POSTGRES_SSL_REJECT_UNAUTHORIZED);
    if (typeof explicitRejectUnauthorized === 'boolean') {
        return {
            rejectUnauthorized: explicitRejectUnauthorized
        };
    }
    const sslMode = readSslModeFromEnvOrUrl(databaseUrl);
    if (!sslMode || sslMode === 'disable') {
        return undefined;
    }
    if (sslMode === 'no-verify') {
        return {
            rejectUnauthorized: false
        };
    }
    if (sslMode === 'require' || sslMode === 'verify-ca' || sslMode === 'verify-full' || sslMode === 'allow' || sslMode === 'prefer') {
        return {
            rejectUnauthorized: true
        };
    }
    return undefined;
}
function getSharedPgPool() {
    if (sharedPool) {
        return sharedPool;
    }
    const databaseUrl = getDatabaseUrlFromEnv();
    const ssl = resolveSslConfig(databaseUrl);
    sharedPool = new __TURBOPACK__imported__module__$5b$externals$5d2f$pg__$5b$external$5d$__$28$pg$2c$__esm_import$2c$__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$pg$40$8$2e$19$2e$0$2f$node_modules$2f$pg$29$__["Pool"]({
        connectionString: databaseUrl,
        ...ssl ? {
            ssl
        } : {},
        max: 12,
        idleTimeoutMillis: 30_000
    });
    return sharedPool;
}
function getSharedSqlClient() {
    const pool = getSharedPgPool();
    return {
        query (text, values) {
            return pool.query(text, values);
        }
    };
}
async function verifyDatabaseConnectivity(client) {
    const sqlClient = client ?? getSharedSqlClient();
    await sqlClient.query('select 1 as ok');
}
async function closeSharedPgPool() {
    if (!sharedPool) {
        return;
    }
    await sharedPool.end();
    sharedPool = undefined;
}
__turbopack_async_result__();
} catch(e) { __turbopack_async_result__(e); } }, false);}),
"[project]/packages/persistence-backplane/src/postgres-rls.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "buildRlsScopeStatements",
    ()=>buildRlsScopeStatements,
    "withRlsScope",
    ()=>withRlsScope
]);
function buildRlsScopeStatements(scope) {
    return [
        {
            text: "select set_config('app.tenant_id', $1, true)",
            values: [
                scope.tenantId
            ]
        },
        {
            text: "select set_config('app.workspace_id', $1, true)",
            values: [
                scope.workspaceId
            ]
        }
    ];
}
async function withRlsScope(client, scope, operation) {
    const statements = buildRlsScopeStatements(scope);
    for (const statement of statements){
        await client.query(statement.text, statement.values);
    }
    return operation();
}
}),
"[project]/apps/frontend/lib/backend/db.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

return __turbopack_context__.a(async (__turbopack_handle_async_dependencies__, __turbopack_async_result__) => { try {

__turbopack_context__.s([
    "queryOne",
    ()=>queryOne,
    "scopedQuery",
    ()=>scopedQuery,
    "sqlClient",
    ()=>sqlClient,
    "unsafeQuery",
    ()=>unsafeQuery
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$persistence$2d$backplane$2f$src$2f$sql$2d$client$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/persistence-backplane/src/sql-client.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$persistence$2d$backplane$2f$src$2f$postgres$2d$rls$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/persistence-backplane/src/postgres-rls.ts [app-route] (ecmascript)");
var __turbopack_async_dependencies__ = __turbopack_handle_async_dependencies__([
    __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$persistence$2d$backplane$2f$src$2f$sql$2d$client$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__
]);
[__TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$persistence$2d$backplane$2f$src$2f$sql$2d$client$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__] = __turbopack_async_dependencies__.then ? (await __turbopack_async_dependencies__)() : __turbopack_async_dependencies__;
;
;
function sqlClient() {
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$persistence$2d$backplane$2f$src$2f$sql$2d$client$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getSharedSqlClient"])();
}
async function scopedQuery(scope, text, values) {
    const client = sqlClient();
    return (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$persistence$2d$backplane$2f$src$2f$postgres$2d$rls$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["withRlsScope"])(client, scope, async ()=>{
        const result = await client.query(text, values);
        return result.rows;
    });
}
async function queryOne(scope, text, values) {
    const rows = await scopedQuery(scope, text, values);
    return rows[0];
}
async function unsafeQuery(text, values) {
    const result = await sqlClient().query(text, values);
    return result.rows;
}
__turbopack_async_result__();
} catch(e) { __turbopack_async_result__(e); } }, false);}),
"[project]/packages/persistence-backplane/src/types.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "ensureScope",
    ()=>ensureScope,
    "scopeKey",
    ()=>scopeKey
]);
function scopeKey(scope) {
    return `${scope.tenantId}:${scope.workspaceId}`;
}
function ensureScope(scope) {
    if (!scope.tenantId || !scope.workspaceId) {
        throw new Error('tenantId and workspaceId are required scope attributes');
    }
    return {
        tenantId: scope.tenantId,
        workspaceId: scope.workspaceId
    };
}
}),
"[project]/packages/persistence-backplane/src/postgres-store.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "PostgresStateStore",
    ()=>PostgresStateStore
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$persistence$2d$backplane$2f$src$2f$postgres$2d$rls$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/persistence-backplane/src/postgres-rls.ts [app-route] (ecmascript)");
;
class PostgresStateStore {
    client;
    constructor(client){
        this.client = client;
    }
    async upsertGoal(scope, row) {
        await (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$persistence$2d$backplane$2f$src$2f$postgres$2d$rls$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["withRlsScope"])(this.client, scope, async ()=>{
            await this.client.query(`insert into goals (
          id, tenant_id, workspace_id, agent_id, kpi, threshold, budget_limit, current_value, status, updated_at
        ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9, now())
        on conflict (tenant_id, workspace_id, id)
        do update set
          agent_id = excluded.agent_id,
          kpi = excluded.kpi,
          threshold = excluded.threshold,
          budget_limit = excluded.budget_limit,
          current_value = excluded.current_value,
          status = excluded.status,
          updated_at = now()`, [
                row.id,
                row.tenantId,
                row.workspaceId,
                row.agentId,
                `${row.ownerEngineId}:${row.title}:${row.comparator}`,
                row.targetValue,
                row.budgetCeiling,
                row.currentValue,
                row.status
            ]);
        });
    }
    async upsertBudgetPolicy(scope, row) {
        await (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$persistence$2d$backplane$2f$src$2f$postgres$2d$rls$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["withRlsScope"])(this.client, scope, async ()=>{
            await this.client.query(`insert into budget_policies (
          tenant_id, workspace_id, agent_id, monthly_ceiling, currency, warning_threshold_pct, updated_at
        ) values ($1,$2,$3,$4,$5,$6, now())
        on conflict (tenant_id, workspace_id, agent_id)
        do update set
          monthly_ceiling = excluded.monthly_ceiling,
          currency = excluded.currency,
          warning_threshold_pct = excluded.warning_threshold_pct,
          updated_at = now()`, [
                row.tenantId,
                row.workspaceId,
                row.agentId,
                row.monthlyCeiling,
                row.currency,
                row.warningThresholdPct
            ]);
        });
    }
    async appendSpend(scope, row) {
        await (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$persistence$2d$backplane$2f$src$2f$postgres$2d$rls$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["withRlsScope"])(this.client, scope, async ()=>{
            await this.client.query(`insert into spend_records (
          id, tenant_id, workspace_id, agent_id, objective_id, amount, note, created_at
        ) values ($1,$2,$3,$4,$5,$6,$7, now())`, [
                row.id,
                row.tenantId,
                row.workspaceId,
                row.agentId,
                row.objectiveId ?? null,
                row.amount,
                row.note ?? null
            ]);
        });
    }
    async upsertSubscription(scope, row) {
        await (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$persistence$2d$backplane$2f$src$2f$postgres$2d$rls$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["withRlsScope"])(this.client, scope, async ()=>{
            await this.client.query(`insert into subscriptions (
          tenant_id, workspace_id, plan, status, stripe_customer_id, base_fee, currency, hard_throttle, updated_at
        ) values ($1,$2,$3,$4,$5,$6,$7,$8, now())
        on conflict (tenant_id, workspace_id)
        do update set
          plan = excluded.plan,
          status = excluded.status,
          stripe_customer_id = excluded.stripe_customer_id,
          base_fee = excluded.base_fee,
          currency = excluded.currency,
          hard_throttle = excluded.hard_throttle,
          updated_at = now()`, [
                row.tenantId,
                row.workspaceId,
                row.plan,
                row.status,
                row.stripeCustomerId ?? null,
                row.baseFee,
                row.currency,
                row.hardThrottle
            ]);
        });
    }
    async appendUsageEvent(scope, row) {
        await (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$persistence$2d$backplane$2f$src$2f$postgres$2d$rls$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["withRlsScope"])(this.client, scope, async ()=>{
            await this.client.query(`insert into usage_events (
          id, tenant_id, workspace_id, metric, quantity, source, created_at
        ) values ($1,$2,$3,$4,$5,$6, now())`, [
                row.id,
                row.tenantId,
                row.workspaceId,
                row.metric,
                row.quantity,
                row.source
            ]);
        });
    }
    async appendAuditEvent(scope, row) {
        await (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$persistence$2d$backplane$2f$src$2f$postgres$2d$rls$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["withRlsScope"])(this.client, scope, async ()=>{
            await this.client.query(`insert into audit_events (
          id, tenant_id, workspace_id, agent_id, objective_id, action, status, risk_impact, created_at
        ) values ($1,$2,$3,$4,$5,$6,$7,$8, now())`, [
                row.id,
                row.tenantId,
                row.workspaceId,
                row.agentId,
                row.objectiveId,
                row.action,
                row.status,
                row.riskImpact
            ]);
        });
    }
    async upsertTenantIntegration(scope, row) {
        await (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$persistence$2d$backplane$2f$src$2f$postgres$2d$rls$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["withRlsScope"])(this.client, scope, async ()=>{
            await this.client.query(`insert into tenant_integrations (
          tenant_id, workspace_id, toolkit_slug, connection_id, composio_user_id, auth_config_id, status, scopes, connected_at, updated_at
        ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9, now())
        on conflict (tenant_id, workspace_id, toolkit_slug)
        do update set
          connection_id = excluded.connection_id,
          composio_user_id = excluded.composio_user_id,
          auth_config_id = excluded.auth_config_id,
          status = excluded.status,
          scopes = excluded.scopes,
          connected_at = excluded.connected_at,
          updated_at = now()`, [
                row.tenantId,
                row.workspaceId,
                row.toolkitSlug,
                row.connectionId,
                row.composioUserId,
                row.authConfigId ?? null,
                row.status,
                row.scopes,
                row.connectedAt
            ]);
        });
    }
    async listTenantIntegrations(scope) {
        return (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$persistence$2d$backplane$2f$src$2f$postgres$2d$rls$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["withRlsScope"])(this.client, scope, async ()=>{
            const result = await this.client.query(`select tenant_id, workspace_id, toolkit_slug, connection_id, composio_user_id, auth_config_id, status, scopes, connected_at
         from tenant_integrations
         order by connected_at desc`);
            return result.rows.map((row)=>({
                    tenantId: row.tenant_id,
                    workspaceId: row.workspace_id,
                    toolkitSlug: row.toolkit_slug,
                    connectionId: row.connection_id,
                    composioUserId: row.composio_user_id,
                    authConfigId: row.auth_config_id ?? undefined,
                    status: row.status,
                    scopes: row.scopes ?? [],
                    connectedAt: row.connected_at
                }));
        });
    }
    async deleteTenantIntegration(scope, connectionId) {
        await (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$persistence$2d$backplane$2f$src$2f$postgres$2d$rls$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["withRlsScope"])(this.client, scope, async ()=>{
            await this.client.query(`delete from tenant_integrations where connection_id = $1`, [
                connectionId
            ]);
        });
    }
    async upsertTenantCustomApiKey(scope, row) {
        await (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$persistence$2d$backplane$2f$src$2f$postgres$2d$rls$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["withRlsScope"])(this.client, scope, async ()=>{
            await this.client.query(`insert into tenant_custom_api_keys (
          tenant_id, workspace_id, integration_slug, label, key_ref, masked_key, status, created_at, updated_at
        ) values ($1,$2,$3,$4,$5,$6,$7, now(), now())
        on conflict (tenant_id, workspace_id, integration_slug)
        do update set
          label = excluded.label,
          key_ref = excluded.key_ref,
          masked_key = excluded.masked_key,
          status = excluded.status,
          updated_at = now()`, [
                row.tenantId,
                row.workspaceId,
                row.integrationSlug,
                row.label,
                row.keyRef,
                row.maskedKey,
                row.status
            ]);
        });
    }
    async listTenantCustomApiKeys(scope) {
        return (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$persistence$2d$backplane$2f$src$2f$postgres$2d$rls$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["withRlsScope"])(this.client, scope, async ()=>{
            const result = await this.client.query(`select tenant_id, workspace_id, integration_slug, label, key_ref, masked_key, status, created_at, updated_at
         from tenant_custom_api_keys
         order by updated_at desc`);
            return result.rows.map((row)=>({
                    tenantId: row.tenant_id,
                    workspaceId: row.workspace_id,
                    integrationSlug: row.integration_slug,
                    label: row.label,
                    keyRef: row.key_ref,
                    maskedKey: row.masked_key,
                    status: row.status,
                    createdAt: row.created_at,
                    updatedAt: row.updated_at
                }));
        });
    }
    async deleteTenantCustomApiKey(scope, integrationSlug) {
        await (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$persistence$2d$backplane$2f$src$2f$postgres$2d$rls$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["withRlsScope"])(this.client, scope, async ()=>{
            await this.client.query(`delete from tenant_custom_api_keys where integration_slug = $1`, [
                integrationSlug
            ]);
        });
    }
    async upsertToolkitCriticalityOverride(scope, row) {
        await (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$persistence$2d$backplane$2f$src$2f$postgres$2d$rls$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["withRlsScope"])(this.client, scope, async ()=>{
            await this.client.query(`insert into toolkit_criticality_overrides (
          tenant_id, workspace_id, agent_id, toolkit_slug, level, updated_by, updated_at
        ) values ($1,$2,$3,$4,$5,$6, now())
        on conflict (tenant_id, workspace_id, agent_id, toolkit_slug)
        do update set
          level = excluded.level,
          updated_by = excluded.updated_by,
          updated_at = now()`, [
                row.tenantId,
                row.workspaceId,
                row.agentId,
                row.toolkitSlug,
                row.level,
                row.updatedBy ?? null
            ]);
        });
    }
    async listToolkitCriticalityOverrides(scope) {
        return (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$persistence$2d$backplane$2f$src$2f$postgres$2d$rls$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["withRlsScope"])(this.client, scope, async ()=>{
            const whereAgent = scope.agentId ? 'where agent_id = $1' : '';
            const values = scope.agentId ? [
                scope.agentId
            ] : [];
            const result = await this.client.query(`select tenant_id, workspace_id, agent_id, toolkit_slug, level, updated_by, updated_at
         from toolkit_criticality_overrides
         ${whereAgent}
         order by agent_id asc, toolkit_slug asc`, values);
            return result.rows.map((item)=>({
                    tenantId: item.tenant_id,
                    workspaceId: item.workspace_id,
                    agentId: item.agent_id,
                    toolkitSlug: item.toolkit_slug,
                    level: item.level,
                    updatedBy: item.updated_by ?? undefined,
                    updatedAt: item.updated_at ?? undefined
                }));
        });
    }
    async deleteToolkitCriticalityOverride(scope, input) {
        await (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$persistence$2d$backplane$2f$src$2f$postgres$2d$rls$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["withRlsScope"])(this.client, scope, async ()=>{
            await this.client.query(`delete from toolkit_criticality_overrides where agent_id = $1 and toolkit_slug = $2`, [
                input.agentId,
                input.toolkitSlug
            ]);
        });
    }
}
}),
"[project]/packages/persistence-backplane/src/redis-store.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "TenantRedisSessionStore",
    ()=>TenantRedisSessionStore,
    "buildRedisSessionKey",
    ()=>buildRedisSessionKey
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$persistence$2d$backplane$2f$src$2f$types$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/persistence-backplane/src/types.ts [app-route] (ecmascript)");
;
function namespacedKey(scope, key) {
    return `tenant:${(0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$persistence$2d$backplane$2f$src$2f$types$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["scopeKey"])(scope)}:${key}`;
}
class TenantRedisSessionStore {
    client;
    constructor(client){
        this.client = client;
    }
    async setSession(scope, key, value, ttlSeconds) {
        const sessionKey = namespacedKey(scope, key);
        await this.client.set(sessionKey, JSON.stringify(value));
        if (ttlSeconds && this.client.expire) {
            await this.client.expire(sessionKey, ttlSeconds);
        }
    }
    async getSession(scope, key) {
        const raw = await this.client.get(namespacedKey(scope, key));
        if (!raw) {
            return undefined;
        }
        return JSON.parse(raw);
    }
    async deleteSession(scope, key) {
        const removed = await this.client.del(namespacedKey(scope, key));
        return removed > 0;
    }
}
function buildRedisSessionKey(scope, key) {
    return namespacedKey(scope, key);
}
}),
"[project]/packages/persistence-backplane/src/toolkit-criticality-overrides-adapter.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "PostgresToolkitCriticalityOverrideAdapter",
    ()=>PostgresToolkitCriticalityOverrideAdapter,
    "createPostgresToolkitCriticalityOverrideAdapter",
    ()=>createPostgresToolkitCriticalityOverrideAdapter
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$persistence$2d$backplane$2f$src$2f$postgres$2d$store$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/persistence-backplane/src/postgres-store.ts [app-route] (ecmascript)");
;
class PostgresToolkitCriticalityOverrideAdapter {
    store;
    constructor(client){
        this.store = new __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$persistence$2d$backplane$2f$src$2f$postgres$2d$store$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["PostgresStateStore"](client);
    }
    async upsertOverride(record) {
        await this.store.upsertToolkitCriticalityOverride({
            tenantId: record.tenantId,
            workspaceId: record.workspaceId
        }, {
            tenantId: record.tenantId,
            workspaceId: record.workspaceId,
            agentId: record.agentId,
            toolkitSlug: record.toolkitSlug,
            level: record.level,
            updatedBy: record.updatedBy,
            updatedAt: record.updatedAt
        });
    }
    async listOverrides(scope) {
        const rows = await this.store.listToolkitCriticalityOverrides(scope);
        const timestamp = new Date().toISOString();
        return rows.map((row)=>({
                tenantId: row.tenantId,
                workspaceId: row.workspaceId,
                agentId: row.agentId,
                toolkitSlug: row.toolkitSlug,
                level: row.level,
                updatedBy: row.updatedBy,
                updatedAt: row.updatedAt ?? timestamp
            }));
    }
    async deleteOverride(input) {
        await this.store.deleteToolkitCriticalityOverride({
            tenantId: input.tenantId,
            workspaceId: input.workspaceId
        }, {
            agentId: input.agentId,
            toolkitSlug: input.toolkitSlug
        });
    }
}
function createPostgresToolkitCriticalityOverrideAdapter(client) {
    return new PostgresToolkitCriticalityOverrideAdapter(client);
}
}),
"[project]/packages/persistence-backplane/src/vector-store.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "TenantVectorNamespaceStore",
    ()=>TenantVectorNamespaceStore,
    "buildVectorTenantFilter",
    ()=>buildVectorTenantFilter
]);
function buildVectorTenantFilter(scope) {
    return {
        must: [
            {
                key: 'tenant_id',
                match: {
                    value: scope.tenantId
                }
            },
            {
                key: 'workspace_id',
                match: {
                    value: scope.workspaceId
                }
            }
        ]
    };
}
class TenantVectorNamespaceStore {
    client;
    collection;
    constructor(client, collection){
        this.client = client;
        this.collection = collection;
    }
    async upsert(scope, id, vector, payload = {}) {
        await this.client.upsert(this.collection, [
            {
                id: `${scope.tenantId}:${scope.workspaceId}:${id}`,
                vector,
                payload: {
                    ...payload,
                    tenant_id: scope.tenantId,
                    workspace_id: scope.workspaceId,
                    source_id: id
                }
            }
        ]);
    }
    async search(scope, vector, topK = 5) {
        return this.client.query({
            collection: this.collection,
            vector,
            topK,
            filter: buildVectorTenantFilter(scope)
        });
    }
}
}),
"[project]/packages/persistence-backplane/src/graph-store.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "TenantGraphStore",
    ()=>TenantGraphStore
]);
class TenantGraphStore {
    client;
    constructor(client){
        this.client = client;
    }
    async upsertNode(scope, input) {
        await this.client.run(`merge (n:Entity {tenant_id: $tenantId, workspace_id: $workspaceId, id: $id})
       set n.type = $type, n.properties = $properties`, {
            tenantId: scope.tenantId,
            workspaceId: scope.workspaceId,
            id: input.id,
            type: input.type,
            properties: input.properties
        });
    }
    async createRelation(scope, input) {
        await this.client.run(`match (a:Entity {tenant_id: $tenantId, workspace_id: $workspaceId, id: $from})
       match (b:Entity {tenant_id: $tenantId, workspace_id: $workspaceId, id: $to})
       merge (a)-[r:RELATES {relation: $relation}]->(b)
       set r.properties = $properties`, {
            tenantId: scope.tenantId,
            workspaceId: scope.workspaceId,
            from: input.from,
            to: input.to,
            relation: input.relation,
            properties: input.properties ?? {}
        });
    }
    async listNeighbors(scope, nodeId) {
        const result = await this.client.run(`match (a:Entity {tenant_id: $tenantId, workspace_id: $workspaceId, id: $nodeId})-[:RELATES]->(b:Entity)
       return b.id as id, b.type as type, b.properties as properties`, {
            tenantId: scope.tenantId,
            workspaceId: scope.workspaceId,
            nodeId
        });
        return result.records;
    }
}
}),
"[project]/packages/persistence-backplane/src/index.ts [app-route] (ecmascript) <locals>", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([]);
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$persistence$2d$backplane$2f$src$2f$types$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/persistence-backplane/src/types.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$persistence$2d$backplane$2f$src$2f$postgres$2d$rls$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/persistence-backplane/src/postgres-rls.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$persistence$2d$backplane$2f$src$2f$postgres$2d$store$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/persistence-backplane/src/postgres-store.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$persistence$2d$backplane$2f$src$2f$redis$2d$store$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/persistence-backplane/src/redis-store.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$persistence$2d$backplane$2f$src$2f$toolkit$2d$criticality$2d$overrides$2d$adapter$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/persistence-backplane/src/toolkit-criticality-overrides-adapter.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$persistence$2d$backplane$2f$src$2f$vector$2d$store$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/persistence-backplane/src/vector-store.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$persistence$2d$backplane$2f$src$2f$graph$2d$store$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/persistence-backplane/src/graph-store.ts [app-route] (ecmascript)");
;
;
;
;
;
;
;
}),
"[project]/services/autonomy-control-layer/budget-governor/src/persistence.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "BudgetPostgresPersistenceAdapter",
    ()=>BudgetPostgresPersistenceAdapter,
    "createBudgetPostgresPersistenceAdapter",
    ()=>createBudgetPostgresPersistenceAdapter
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$persistence$2d$backplane$2f$src$2f$index$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/packages/persistence-backplane/src/index.ts [app-route] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$persistence$2d$backplane$2f$src$2f$postgres$2d$store$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/persistence-backplane/src/postgres-store.ts [app-route] (ecmascript)");
;
class BudgetPostgresPersistenceAdapter {
    store;
    constructor(store){
        this.store = store;
    }
    async upsertBudgetState(state) {
        await this.store.upsertBudgetPolicy({
            tenantId: state.tenantId,
            workspaceId: state.workspaceId
        }, {
            tenantId: state.tenantId,
            workspaceId: state.workspaceId,
            agentId: state.agentId,
            engineId: state.engineId,
            monthlyCeiling: state.monthlyCeiling,
            warningThresholdPct: state.warningThresholdPct,
            currency: state.currency
        });
    }
    async appendSpend(record) {
        await this.store.appendSpend({
            tenantId: record.tenantId,
            workspaceId: record.workspaceId
        }, {
            id: `${record.engineId}:${record.timestamp}:${Math.random().toString(16).slice(2, 8)}`,
            tenantId: record.tenantId,
            workspaceId: record.workspaceId,
            agentId: record.agentId,
            engineId: record.engineId,
            amount: record.amount,
            objectiveId: record.objectiveId,
            note: record.note
        });
    }
}
function createBudgetPostgresPersistenceAdapter(client) {
    return new BudgetPostgresPersistenceAdapter(new __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$persistence$2d$backplane$2f$src$2f$postgres$2d$store$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["PostgresStateStore"](client));
}
}),
"[project]/services/autonomy-control-layer/goal-objective-engine/src/persistence.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "GoalPostgresPersistenceAdapter",
    ()=>GoalPostgresPersistenceAdapter,
    "createGoalPostgresPersistenceAdapter",
    ()=>createGoalPostgresPersistenceAdapter
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$persistence$2d$backplane$2f$src$2f$index$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/packages/persistence-backplane/src/index.ts [app-route] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$persistence$2d$backplane$2f$src$2f$postgres$2d$store$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/persistence-backplane/src/postgres-store.ts [app-route] (ecmascript)");
;
class GoalPostgresPersistenceAdapter {
    store;
    constructor(store){
        this.store = store;
    }
    async upsertGoal(goal) {
        await this.store.upsertGoal({
            tenantId: goal.tenantId,
            workspaceId: goal.workspaceId
        }, {
            id: goal.id,
            tenantId: goal.tenantId,
            workspaceId: goal.workspaceId,
            agentId: goal.agentId,
            ownerEngineId: goal.ownerEngineId,
            title: goal.title,
            comparator: goal.comparator,
            targetValue: goal.targetValue,
            currentValue: goal.currentValue,
            escalationThresholdPct: goal.escalationThresholdPct,
            budgetCeiling: goal.budgetCeiling,
            status: goal.status
        });
    }
}
function createGoalPostgresPersistenceAdapter(client) {
    return new GoalPostgresPersistenceAdapter(new __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$persistence$2d$backplane$2f$src$2f$postgres$2d$store$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["PostgresStateStore"](client));
}
}),
"[project]/services/governance-risk-engine/audit-risk-intelligence/src/persistence.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "AuditPostgresPersistenceAdapter",
    ()=>AuditPostgresPersistenceAdapter,
    "createAuditPostgresPersistenceAdapter",
    ()=>createAuditPostgresPersistenceAdapter
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$persistence$2d$backplane$2f$src$2f$index$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/packages/persistence-backplane/src/index.ts [app-route] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$persistence$2d$backplane$2f$src$2f$postgres$2d$store$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/persistence-backplane/src/postgres-store.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$persistence$2d$backplane$2f$src$2f$postgres$2d$rls$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/persistence-backplane/src/postgres-rls.ts [app-route] (ecmascript)");
;
class AuditPostgresPersistenceAdapter {
    client;
    store;
    constructor(client){
        this.client = client;
        this.store = new __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$persistence$2d$backplane$2f$src$2f$postgres$2d$store$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["PostgresStateStore"](client);
    }
    async appendAuditEvent(event) {
        await this.store.appendAuditEvent({
            tenantId: event.tenantId,
            workspaceId: event.workspaceId
        }, {
            id: event.id,
            tenantId: event.tenantId,
            workspaceId: event.workspaceId,
            agentId: event.agentId,
            objectiveId: event.objectiveId,
            action: event.action,
            status: event.status,
            riskImpact: event.riskImpact
        });
    }
    async appendImmutableRecord(record) {
        await (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$persistence$2d$backplane$2f$src$2f$postgres$2d$rls$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["withRlsScope"])(this.client, {
            tenantId: record.tenantId,
            workspaceId: record.workspaceId
        }, async ()=>{
            await this.client.query(`insert into immutable_audit_archive (
            id, tenant_id, workspace_id, objective_id, event_id, payload_hash, previous_hash, chain_hash, object_key, created_at
          ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9, now())`, [
                record.id,
                record.tenantId,
                record.workspaceId,
                record.objectiveId,
                record.eventId,
                record.payloadHash,
                record.previousHash,
                record.chainHash,
                record.objectKey
            ]);
        });
    }
}
function createAuditPostgresPersistenceAdapter(client) {
    return new AuditPostgresPersistenceAdapter(client);
}
}),
"[project]/services/integrations-core/src/persistence.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "IntegrationsPostgresPersistenceAdapter",
    ()=>IntegrationsPostgresPersistenceAdapter,
    "createIntegrationsPostgresPersistenceAdapter",
    ()=>createIntegrationsPostgresPersistenceAdapter
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$persistence$2d$backplane$2f$src$2f$index$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/packages/persistence-backplane/src/index.ts [app-route] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$persistence$2d$backplane$2f$src$2f$postgres$2d$store$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/persistence-backplane/src/postgres-store.ts [app-route] (ecmascript)");
;
class IntegrationsPostgresPersistenceAdapter {
    store;
    constructor(client){
        this.store = new __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$persistence$2d$backplane$2f$src$2f$postgres$2d$store$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["PostgresStateStore"](client);
    }
    async upsertConnection(record) {
        await this.store.upsertTenantIntegration({
            tenantId: record.tenantId,
            workspaceId: record.workspaceId
        }, {
            tenantId: record.tenantId,
            workspaceId: record.workspaceId,
            toolkitSlug: record.toolkitSlug,
            connectionId: record.connectionId,
            composioUserId: record.userId,
            authConfigId: record.authConfigId,
            status: record.status,
            scopes: record.scopes,
            connectedAt: record.connectedAt
        });
    }
    async listConnections(scope) {
        const rows = await this.store.listTenantIntegrations(scope);
        return rows.map((row)=>({
                tenantId: row.tenantId,
                workspaceId: row.workspaceId,
                userId: row.composioUserId,
                toolkitSlug: row.toolkitSlug,
                connectionId: row.connectionId,
                status: row.status,
                scopes: row.scopes,
                authConfigId: row.authConfigId,
                connectedAt: row.connectedAt,
                updatedAt: row.connectedAt
            }));
    }
    deleteConnection(scope, connectionId) {
        return this.store.deleteTenantIntegration(scope, connectionId);
    }
    async upsertCustomApiKey(record) {
        await this.store.upsertTenantCustomApiKey({
            tenantId: record.tenantId,
            workspaceId: record.workspaceId
        }, {
            tenantId: record.tenantId,
            workspaceId: record.workspaceId,
            integrationSlug: record.integrationSlug,
            label: record.label,
            keyRef: record.keyRef,
            maskedKey: record.maskedKey,
            status: record.status
        });
    }
    async listCustomApiKeys(scope) {
        const rows = await this.store.listTenantCustomApiKeys(scope);
        const timestamp = new Date().toISOString();
        return rows.map((row)=>({
                tenantId: row.tenantId,
                workspaceId: row.workspaceId,
                integrationSlug: row.integrationSlug,
                label: row.label,
                keyRef: row.keyRef,
                maskedKey: row.maskedKey,
                status: row.status,
                createdAt: row.createdAt ?? timestamp,
                updatedAt: row.updatedAt ?? timestamp
            }));
    }
    deleteCustomApiKey(scope, integrationSlug) {
        return this.store.deleteTenantCustomApiKey(scope, integrationSlug);
    }
}
function createIntegrationsPostgresPersistenceAdapter(client) {
    return new IntegrationsPostgresPersistenceAdapter(client);
}
}),
"[project]/services/operations-finance-engine/saas-billing-core/src/persistence.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "BillingPostgresPersistenceAdapter",
    ()=>BillingPostgresPersistenceAdapter,
    "createBillingPostgresPersistenceAdapter",
    ()=>createBillingPostgresPersistenceAdapter
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$persistence$2d$backplane$2f$src$2f$index$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/packages/persistence-backplane/src/index.ts [app-route] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$persistence$2d$backplane$2f$src$2f$postgres$2d$store$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/persistence-backplane/src/postgres-store.ts [app-route] (ecmascript)");
;
class BillingPostgresPersistenceAdapter {
    store;
    constructor(store){
        this.store = store;
    }
    async upsertSubscription(subscription) {
        await this.store.upsertSubscription({
            tenantId: subscription.tenantId,
            workspaceId: subscription.workspaceId
        }, {
            tenantId: subscription.tenantId,
            workspaceId: subscription.workspaceId,
            plan: subscription.plan,
            status: subscription.status,
            stripeCustomerId: subscription.stripeCustomerId,
            baseFee: subscription.baseFee,
            currency: subscription.currency,
            hardThrottle: subscription.hardThrottle
        });
    }
    async appendUsageEvent(event) {
        await this.store.appendUsageEvent({
            tenantId: event.tenantId,
            workspaceId: event.workspaceId
        }, {
            id: event.id,
            tenantId: event.tenantId,
            workspaceId: event.workspaceId,
            metric: event.metric,
            quantity: event.quantity,
            source: event.source
        });
    }
    async appendWebhookEvent(_event) {
    // Webhook events can be stored in dedicated webhook tables/queues.
    }
}
function createBillingPostgresPersistenceAdapter(client) {
    return new BillingPostgresPersistenceAdapter(new __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$persistence$2d$backplane$2f$src$2f$postgres$2d$store$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["PostgresStateStore"](client));
}
}),
"[project]/services/intelligence-evolution-core/knowledge-graph/src/persistence.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "KnowledgeGraphPersistenceAdapter",
    ()=>KnowledgeGraphPersistenceAdapter,
    "createKnowledgeGraphPostgresPersistenceAdapter",
    ()=>createKnowledgeGraphPostgresPersistenceAdapter
]);
class KnowledgeGraphPersistenceAdapter {
    client;
    schemaReady;
    constructor(client){
        this.client = client;
    }
    ensureSchema() {
        if (this.schemaReady) {
            return this.schemaReady;
        }
        this.schemaReady = (async ()=>{
            await this.client.query(`create table if not exists knowledge_graph_nodes (
          tenant_id text not null,
          workspace_id text not null,
          node_id text not null,
          node_type text not null,
          properties jsonb not null default '{}'::jsonb,
          created_at timestamptz not null default now(),
          updated_at timestamptz not null default now(),
          primary key (tenant_id, workspace_id, node_id)
        )`);
            await this.client.query(`create table if not exists knowledge_graph_relations (
          tenant_id text not null,
          workspace_id text not null,
          from_node_id text not null,
          to_node_id text not null,
          relation text not null,
          properties jsonb not null default '{}'::jsonb,
          created_at timestamptz not null default now(),
          updated_at timestamptz not null default now(),
          primary key (tenant_id, workspace_id, from_node_id, to_node_id, relation)
        )`);
        })();
        return this.schemaReady;
    }
    async recordDecision(decision) {
        await this.ensureSchema();
        await this.client.query(`insert into knowledge_graph_nodes (
        tenant_id, workspace_id, node_id, node_type, properties, updated_at
      ) values ($1, $2, $3, $4, $5::jsonb, now())
      on conflict (tenant_id, workspace_id, node_id)
      do update set
        node_type = excluded.node_type,
        properties = excluded.properties,
        updated_at = now()`, [
            decision.tenantId,
            decision.workspaceId,
            decision.id,
            'decision',
            JSON.stringify({
                objectiveId: decision.objectiveId,
                engineId: decision.engineId,
                summary: decision.summary,
                estimatedCost: decision.estimatedCost,
                agentId: decision.agentId,
                timestamp: decision.timestamp
            })
        ]);
    }
    async recordOutcome(outcome) {
        await this.ensureSchema();
        const outcomeNodeId = `${outcome.decisionId}:outcome:${outcome.timestamp}`;
        await this.client.query(`insert into knowledge_graph_nodes (
        tenant_id, workspace_id, node_id, node_type, properties, updated_at
      ) values ($1, $2, $3, $4, $5::jsonb, now())
      on conflict (tenant_id, workspace_id, node_id)
      do update set
        node_type = excluded.node_type,
        properties = excluded.properties,
        updated_at = now()`, [
            outcome.tenantId,
            outcome.workspaceId,
            outcomeNodeId,
            'outcome',
            JSON.stringify({
                decisionId: outcome.decisionId,
                objectiveId: outcome.objectiveId,
                success: outcome.success,
                kpiDelta: outcome.kpiDelta,
                note: outcome.note,
                agentId: outcome.agentId,
                timestamp: outcome.timestamp
            })
        ]);
        await this.client.query(`insert into knowledge_graph_relations (
        tenant_id, workspace_id, from_node_id, to_node_id, relation, properties, updated_at
      ) values ($1, $2, $3, $4, $5, $6::jsonb, now())
      on conflict (tenant_id, workspace_id, from_node_id, to_node_id, relation)
      do update set
        properties = excluded.properties,
        updated_at = now()`, [
            outcome.tenantId,
            outcome.workspaceId,
            outcome.decisionId,
            outcomeNodeId,
            'decision_outcome',
            JSON.stringify({
                agentId: outcome.agentId,
                timestamp: outcome.timestamp
            })
        ]);
    }
    async recordRelation(relation) {
        await this.ensureSchema();
        await this.client.query(`insert into knowledge_graph_relations (
        tenant_id, workspace_id, from_node_id, to_node_id, relation, properties, updated_at
      ) values ($1, $2, $3, $4, $5, $6::jsonb, now())
      on conflict (tenant_id, workspace_id, from_node_id, to_node_id, relation)
      do update set
        properties = excluded.properties,
        updated_at = now()`, [
            relation.tenantId,
            relation.workspaceId,
            relation.from,
            relation.to,
            relation.relation,
            JSON.stringify({
                agentId: relation.agentId,
                timestamp: relation.timestamp
            })
        ]);
    }
}
function createKnowledgeGraphPostgresPersistenceAdapter(client) {
    return new KnowledgeGraphPersistenceAdapter(client);
}
}),
"[project]/apps/frontend/lib/backend/env.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "getBackendEnv",
    ()=>getBackendEnv
]);
function required(name) {
    const value = process.env[name]?.trim();
    if (!value) {
        throw new Error(`${name} is required for API runtime`);
    }
    return value;
}
let cached;
function getBackendEnv() {
    if (cached) {
        return cached;
    }
    cached = {
        gatewayAuthSecret: required('GATEWAY_AUTH_SECRET'),
        databaseUrl: required('DATABASE_URL'),
        redisUrl: required('REDIS_URL'),
        stripeSecretKey: required('STRIPE_SECRET_KEY'),
        composioApiKey: required('COMPOSIO_API_KEY'),
        openAiApiKey: required('OPENAI_API_KEY')
    };
    process.env.AI_OFFICE_ENFORCE_REAL_MODE = 'true';
    return cached;
}
}),
"[project]/apps/frontend/lib/backend/bootstrap.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

return __turbopack_context__.a(async (__turbopack_handle_async_dependencies__, __turbopack_async_result__) => { try {

__turbopack_context__.s([
    "initializeBackendRuntime",
    ()=>initializeBackendRuntime
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$persistence$2d$backplane$2f$src$2f$sql$2d$client$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/persistence-backplane/src/sql-client.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$budget$2d$governor$2f$src$2f$persistence$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/services/autonomy-control-layer/budget-governor/src/persistence.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$budget$2d$governor$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/services/autonomy-control-layer/budget-governor/src/service.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$goal$2d$objective$2d$engine$2f$src$2f$persistence$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/services/autonomy-control-layer/goal-objective-engine/src/persistence.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$goal$2d$objective$2d$engine$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/services/autonomy-control-layer/goal-objective-engine/src/service.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$governance$2d$risk$2d$engine$2f$audit$2d$risk$2d$intelligence$2f$src$2f$persistence$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/services/governance-risk-engine/audit-risk-intelligence/src/persistence.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$governance$2d$risk$2d$engine$2f$audit$2d$risk$2d$intelligence$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/services/governance-risk-engine/audit-risk-intelligence/src/service.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$integrations$2d$core$2f$src$2f$persistence$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/services/integrations-core/src/persistence.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$integrations$2d$core$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/services/integrations-core/src/service.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$operations$2d$finance$2d$engine$2f$saas$2d$billing$2d$core$2f$src$2f$persistence$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/services/operations-finance-engine/saas-billing-core/src/persistence.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$operations$2d$finance$2d$engine$2f$saas$2d$billing$2d$core$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/services/operations-finance-engine/saas-billing-core/src/service.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$intelligence$2d$evolution$2d$core$2f$knowledge$2d$graph$2f$src$2f$persistence$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/services/intelligence-evolution-core/knowledge-graph/src/persistence.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$intelligence$2d$evolution$2d$core$2f$knowledge$2d$graph$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/services/intelligence-evolution-core/knowledge-graph/src/service.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$persistence$2d$backplane$2f$src$2f$toolkit$2d$criticality$2d$overrides$2d$adapter$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/persistence-backplane/src/toolkit-criticality-overrides-adapter.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$agent$2d$framework$2f$src$2f$toolkit$2d$criticality$2d$map$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/packages/agent-framework/src/toolkit-criticality-map.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$env$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/apps/frontend/lib/backend/env.ts [app-route] (ecmascript)");
var __turbopack_async_dependencies__ = __turbopack_handle_async_dependencies__([
    __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$persistence$2d$backplane$2f$src$2f$sql$2d$client$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__
]);
[__TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$persistence$2d$backplane$2f$src$2f$sql$2d$client$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__] = __turbopack_async_dependencies__.then ? (await __turbopack_async_dependencies__)() : __turbopack_async_dependencies__;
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
;
;
;
;
let initialized = false;
function initializeBackendRuntime() {
    if (initialized) {
        return;
    }
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$env$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getBackendEnv"])();
    process.env.AI_OFFICE_ENFORCE_REAL_MODE = 'true';
    process.env.BILLING_ENFORCEMENT_MODE = 'required';
    const client = (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$persistence$2d$backplane$2f$src$2f$sql$2d$client$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getSharedSqlClient"])();
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$budget$2d$governor$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["setBudgetPersistenceAdapter"])((0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$budget$2d$governor$2f$src$2f$persistence$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["createBudgetPostgresPersistenceAdapter"])(client));
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$goal$2d$objective$2d$engine$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["setGoalPersistenceAdapter"])((0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$goal$2d$objective$2d$engine$2f$src$2f$persistence$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["createGoalPostgresPersistenceAdapter"])(client));
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$governance$2d$risk$2d$engine$2f$audit$2d$risk$2d$intelligence$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["setAuditPersistenceAdapter"])((0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$governance$2d$risk$2d$engine$2f$audit$2d$risk$2d$intelligence$2f$src$2f$persistence$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["createAuditPostgresPersistenceAdapter"])(client));
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$integrations$2d$core$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["setIntegrationsPersistenceAdapter"])((0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$integrations$2d$core$2f$src$2f$persistence$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["createIntegrationsPostgresPersistenceAdapter"])(client));
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$operations$2d$finance$2d$engine$2f$saas$2d$billing$2d$core$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["setBillingPersistenceAdapter"])((0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$operations$2d$finance$2d$engine$2f$saas$2d$billing$2d$core$2f$src$2f$persistence$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["createBillingPostgresPersistenceAdapter"])(client));
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$intelligence$2d$evolution$2d$core$2f$knowledge$2d$graph$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["setKnowledgePersistenceAdapter"])((0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$intelligence$2d$evolution$2d$core$2f$knowledge$2d$graph$2f$src$2f$persistence$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["createKnowledgeGraphPostgresPersistenceAdapter"])(client));
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$agent$2d$framework$2f$src$2f$toolkit$2d$criticality$2d$map$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["setToolkitCriticalityOverridePersistenceAdapter"])((0, __TURBOPACK__imported__module__$5b$project$5d2f$packages$2f$persistence$2d$backplane$2f$src$2f$toolkit$2d$criticality$2d$overrides$2d$adapter$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["createPostgresToolkitCriticalityOverrideAdapter"])(client));
    initialized = true;
}
__turbopack_async_result__();
} catch(e) { __turbopack_async_result__(e); } }, false);}),
"[project]/apps/frontend/lib/backend/api-core.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

return __turbopack_context__.a(async (__turbopack_handle_async_dependencies__, __turbopack_async_result__) => { try {

__turbopack_context__.s([
    "ApiError",
    ()=>ApiError,
    "authorizeRequest",
    ()=>authorizeRequest,
    "bootstrapWorkspaceSelection",
    ()=>bootstrapWorkspaceSelection,
    "createWorkspaceGoal",
    ()=>createWorkspaceGoal,
    "deleteToolkitCriticalityOverrideRecord",
    ()=>deleteToolkitCriticalityOverrideRecord,
    "ensureDefaultGoals",
    ()=>ensureDefaultGoals,
    "ensureWorkspaceBootstrap",
    ()=>ensureWorkspaceBootstrap,
    "groupFromDepartment",
    ()=>groupFromDepartment,
    "loadAuditEvents",
    ()=>loadAuditEvents,
    "loadMarketplaceSelection",
    ()=>loadMarketplaceSelection,
    "loadToolkitCriticalityOverrides",
    ()=>loadToolkitCriticalityOverrides,
    "loadWorkspaceAgents",
    ()=>loadWorkspaceAgents,
    "loadWorkspaceBudgets",
    ()=>loadWorkspaceBudgets,
    "loadWorkspaceGoals",
    ()=>loadWorkspaceGoals,
    "loadWorkspaceStatus",
    ()=>loadWorkspaceStatus,
    "loginAccount",
    ()=>loginAccount,
    "saveMarketplaceSelection",
    ()=>saveMarketplaceSelection,
    "scopeFromAuth",
    ()=>scopeFromAuth,
    "signupAccount",
    ()=>signupAccount,
    "updateWorkspaceAgent",
    ()=>updateWorkspaceAgent,
    "updateWorkspaceBudget",
    ()=>updateWorkspaceBudget,
    "updateWorkspaceGoal",
    ()=>updateWorkspaceGoal,
    "upsertToolkitCriticalityOverrideRecord",
    ()=>upsertToolkitCriticalityOverrideRecord
]);
var __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$crypto__$5b$external$5d$__$28$node$3a$crypto$2c$__cjs$29$__ = __turbopack_context__.i("[externals]/node:crypto [external] (node:crypto, cjs)");
var __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$infrastructure$2d$core$2f$api$2d$gateway$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/services/infrastructure-core/api-gateway/src/service.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$goal$2d$objective$2d$engine$2f$src$2f$controller$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/services/autonomy-control-layer/goal-objective-engine/src/controller.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$budget$2d$governor$2f$src$2f$controller$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/services/autonomy-control-layer/budget-governor/src/controller.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$operations$2d$finance$2d$engine$2f$saas$2d$billing$2d$core$2f$src$2f$controller$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/services/operations-finance-engine/saas-billing-core/src/controller.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/apps/frontend/lib/backend/auth.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$agent$2d$catalog$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/apps/frontend/lib/backend/agent-catalog.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/apps/frontend/lib/backend/db.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$bootstrap$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/apps/frontend/lib/backend/bootstrap.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$env$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/apps/frontend/lib/backend/env.ts [app-route] (ecmascript)");
var __turbopack_async_dependencies__ = __turbopack_handle_async_dependencies__([
    __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__,
    __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$bootstrap$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__
]);
[__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$bootstrap$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__] = __turbopack_async_dependencies__.then ? (await __turbopack_async_dependencies__)() : __turbopack_async_dependencies__;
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
const DEFAULT_ROLES = [
    'workspace_admin',
    'workspace_operator',
    'workspace_viewer',
    'billing_admin',
    'security_admin'
];
(0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$infrastructure$2d$core$2f$api$2d$gateway$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["registerRoutePolicy"])({
    path: '/v1/workspace/status',
    methods: [
        'GET'
    ],
    requiredRoles: [
        'workspace_viewer'
    ]
});
(0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$infrastructure$2d$core$2f$api$2d$gateway$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["registerRoutePolicy"])({
    path: '/v1/workspace/agents',
    methods: [
        'GET',
        'PATCH'
    ],
    requiredRoles: [
        'workspace_operator'
    ]
});
(0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$infrastructure$2d$core$2f$api$2d$gateway$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["registerRoutePolicy"])({
    path: '/v1/marketplace/selection',
    methods: [
        'GET',
        'POST'
    ],
    requiredRoles: [
        'workspace_operator'
    ]
});
(0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$infrastructure$2d$core$2f$api$2d$gateway$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["registerRoutePolicy"])({
    path: '/v1/goals',
    methods: [
        'GET',
        'POST',
        'PATCH'
    ],
    requiredRoles: [
        'workspace_operator'
    ]
});
(0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$infrastructure$2d$core$2f$api$2d$gateway$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["registerRoutePolicy"])({
    path: '/v1/budgets',
    methods: [
        'GET',
        'PATCH',
        'POST'
    ],
    requiredRoles: [
        'billing_admin'
    ]
});
(0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$infrastructure$2d$core$2f$api$2d$gateway$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["registerRoutePolicy"])({
    path: '/v1/execution/jobs',
    methods: [
        'GET',
        'POST'
    ],
    requiredRoles: [
        'workspace_operator'
    ]
});
class ApiError extends Error {
    status;
    details;
    constructor(status, message, details){
        super(message);
        this.status = status;
        this.details = details;
    }
}
function groupFromDepartment(department) {
    switch(department){
        case 'Executive Intelligence':
            return 'executive';
        case 'Revenue & Sales':
            return 'revenue';
        case 'Marketing & Growth':
            return 'marketing';
        case 'Product & Development':
            return 'product';
        case 'Creative & Brand':
            return 'creative';
        case 'AI Engineering':
            return 'ai-core';
        case 'Operations & Finance':
            return 'operations';
        case 'Industry Adaptation':
            return 'industry';
        case 'Governance & Risk':
            return 'governance';
        case 'Infrastructure Core':
            return 'infrastructure';
        case 'Intelligence & Evolution':
            return 'evolution';
        case 'Autonomy Control':
            return 'autonomy';
        default:
            return 'operations';
    }
}
function scopeFromAuth(auth) {
    return {
        tenantId: auth.tenantId,
        workspaceId: auth.workspaceId
    };
}
function normalizeBillingPlanInput(value) {
    const normalized = String(value ?? '').trim().toLowerCase();
    if (normalized === 'free' || normalized === 'pro' || normalized === 'enterprise') {
        return normalized;
    }
    if (normalized === 'starter') {
        return 'free';
    }
    if (normalized === 'growth') {
        return 'pro';
    }
    return 'pro';
}
function normalizeBillingSubscriptionStatus(value) {
    const normalized = String(value ?? '').trim().toLowerCase();
    switch(normalized){
        case 'trialing':
        case 'active':
        case 'past_due':
        case 'canceled':
            return normalized;
        default:
            return 'active';
    }
}
async function ensureBillingSubscriptionLoaded(scope) {
    if (__TURBOPACK__imported__module__$5b$project$5d2f$services$2f$operations$2d$finance$2d$engine$2f$saas$2d$billing$2d$core$2f$src$2f$controller$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["saasBillingCoreController"].getSubscription(scope)) {
        return;
    }
    const existingRows = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["scopedQuery"])(scope, `select plan, status, stripe_customer_id, currency, hard_throttle
     from subscriptions
     where tenant_id = $1 and workspace_id = $2
     limit 1`, [
        scope.tenantId,
        scope.workspaceId
    ]);
    const existing = existingRows[0];
    if (existing) {
        __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$operations$2d$finance$2d$engine$2f$saas$2d$billing$2d$core$2f$src$2f$controller$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["saasBillingCoreController"].upsertSubscription({
            tenantId: scope.tenantId,
            workspaceId: scope.workspaceId,
            plan: normalizeBillingPlanInput(existing.plan),
            status: normalizeBillingSubscriptionStatus(existing.status),
            stripeCustomerId: existing.stripe_customer_id ?? undefined,
            currency: existing.currency === 'INR' ? 'INR' : 'USD',
            hardThrottle: typeof existing.hard_throttle === 'boolean' ? existing.hard_throttle : undefined
        });
        return;
    }
    const workspaceRows = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["scopedQuery"])(scope, `select coalesce(t.plan_tier, 'pro') as plan_tier
     from workspaces w
     join tenants t on t.id = w.tenant_id
     where w.tenant_id = $1 and w.id = $2
     limit 1`, [
        scope.tenantId,
        scope.workspaceId
    ]);
    const plan = normalizeBillingPlanInput(workspaceRows[0]?.plan_tier);
    __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$operations$2d$finance$2d$engine$2f$saas$2d$billing$2d$core$2f$src$2f$controller$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["saasBillingCoreController"].upsertSubscription({
        tenantId: scope.tenantId,
        workspaceId: scope.workspaceId,
        plan,
        status: 'active'
    });
}
function assertEmail(email) {
    const normalized = email.trim().toLowerCase();
    if (!normalized || !normalized.includes('@')) {
        throw new ApiError(400, 'A valid email is required');
    }
    return normalized;
}
function assertWorkspaceName(name) {
    const normalized = name.trim();
    if (normalized.length < 2) {
        throw new ApiError(400, 'Workspace name must be at least 2 characters');
    }
    return normalized;
}
function slugify(value) {
    return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '').slice(0, 48);
}
async function authorizeRequest(request, endpointPath, method, allowPublic = false) {
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$bootstrap$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["initializeBackendRuntime"])();
    const env = (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$env$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getBackendEnv"])();
    if (allowPublic) {
        try {
            const claims = (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["verifyRequestClaims"])(request, env.gatewayAuthSecret);
            return {
                userId: claims.sub,
                email: typeof claims.email === 'string' ? claims.email : undefined,
                tenantId: claims.tenantId,
                workspaceId: claims.workspaceId,
                roles: claims.roles
            };
        } catch  {
            return undefined;
        }
    }
    let claims;
    try {
        claims = (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["verifyRequestClaims"])(request, env.gatewayAuthSecret);
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Missing authentication token';
        throw new ApiError(401, message);
    }
    const authHeader = request.headers.get('authorization')?.trim();
    const cookieToken = request.cookies.get('ao_auth_token')?.value?.trim();
    const forwardedAuthorization = authHeader && authHeader.length > 0 ? authHeader : cookieToken && cookieToken.length > 0 ? `Bearer ${cookieToken}` : undefined;
    const auth = (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$infrastructure$2d$core$2f$api$2d$gateway$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["evaluateGatewayRequest"])({
        path: endpointPath,
        method,
        headers: {
            authorization: forwardedAuthorization,
            cookie: request.headers.get('cookie') ?? ''
        },
        tenantId: claims.tenantId,
        workspaceId: claims.workspaceId
    });
    if (!auth.allowed) {
        throw new ApiError(auth.status, auth.reason);
    }
    await ensureBillingSubscriptionLoaded({
        tenantId: claims.tenantId,
        workspaceId: claims.workspaceId
    });
    return {
        userId: claims.sub,
        email: typeof claims.email === 'string' ? claims.email : undefined,
        tenantId: claims.tenantId,
        workspaceId: claims.workspaceId,
        roles: claims.roles
    };
}
async function ensureTenantAndWorkspace(input) {
    await (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["unsafeQuery"])(`insert into tenants (id, name, plan_tier)
     values ($1, $2, 'pro')
     on conflict (id) do update set name = excluded.name`, [
        input.tenantId,
        input.tenantName
    ]);
    await (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["unsafeQuery"])(`insert into workspaces (id, tenant_id, name)
     values ($1, $2, $3)
     on conflict (id) do update set name = excluded.name`, [
        input.workspaceId,
        input.tenantId,
        input.workspaceName
    ]);
}
async function ensureWorkspaceMembership(input) {
    await (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["unsafeQuery"])(`insert into workspace_memberships (tenant_id, workspace_id, user_id, roles)
     values ($1, $2, $3, $4::text[])
     on conflict (tenant_id, workspace_id, user_id)
     do update set roles = excluded.roles, updated_at = now()`, [
        input.tenantId,
        input.workspaceId,
        input.userId,
        input.roles
    ]);
}
async function signupAccount(input) {
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$bootstrap$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["initializeBackendRuntime"])();
    const env = (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$env$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getBackendEnv"])();
    const email = assertEmail(input.email);
    const workspaceName = assertWorkspaceName(input.workspaceName);
    const tenantName = input.tenantName?.trim() || `${workspaceName} Tenant`;
    const passwordHash = (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["hashPassword"])(input.password);
    const existing = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["unsafeQuery"])(`select id from app_users where email = $1 limit 1`, [
        email
    ]);
    if (existing[0]) {
        throw new ApiError(409, 'User with this email already exists');
    }
    const userId = `user-${(0, __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$crypto__$5b$external$5d$__$28$node$3a$crypto$2c$__cjs$29$__["randomUUID"])()}`;
    const tenantId = `tenant-${slugify(tenantName)}-${(0, __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$crypto__$5b$external$5d$__$28$node$3a$crypto$2c$__cjs$29$__["randomUUID"])().slice(0, 8)}`;
    const workspaceId = `workspace-${slugify(workspaceName)}-${(0, __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$crypto__$5b$external$5d$__$28$node$3a$crypto$2c$__cjs$29$__["randomUUID"])().slice(0, 8)}`;
    await (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["unsafeQuery"])(`insert into app_users (id, email, password_hash, display_name)
     values ($1, $2, $3, $4)`, [
        userId,
        email,
        passwordHash,
        email.split('@')[0]
    ]);
    await ensureTenantAndWorkspace({
        tenantId,
        tenantName,
        workspaceId,
        workspaceName
    });
    await ensureWorkspaceMembership({
        tenantId,
        workspaceId,
        userId,
        roles: [
            ...DEFAULT_ROLES
        ]
    });
    __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$operations$2d$finance$2d$engine$2f$saas$2d$billing$2d$core$2f$src$2f$controller$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["saasBillingCoreController"].upsertSubscription({
        tenantId,
        workspaceId,
        plan: 'pro',
        status: 'active'
    });
    const token = (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["createJwtToken"])({
        secret: env.gatewayAuthSecret,
        userId,
        email,
        tenantId,
        workspaceId,
        roles: [
            ...DEFAULT_ROLES
        ]
    });
    return {
        token,
        tenantId,
        workspaceId
    };
}
async function loginAccount(input) {
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$bootstrap$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["initializeBackendRuntime"])();
    const env = (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$env$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getBackendEnv"])();
    const email = assertEmail(input.email);
    const users = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["unsafeQuery"])(`select id, password_hash from app_users where email = $1 limit 1`, [
        email
    ]);
    const user = users[0];
    if (!user || !(0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["verifyPassword"])(input.password, user.password_hash)) {
        throw new ApiError(401, 'Invalid email or password');
    }
    const memberships = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["unsafeQuery"])(`select tenant_id, workspace_id, roles
     from workspace_memberships
     where user_id = $1
     order by updated_at desc
     limit 1`, [
        user.id
    ]);
    const membership = memberships[0];
    if (!membership) {
        throw new ApiError(403, 'No workspace membership found for this account');
    }
    const roles = membership.roles?.length ? membership.roles : [
        ...DEFAULT_ROLES
    ];
    const token = (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$auth$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["createJwtToken"])({
        secret: env.gatewayAuthSecret,
        userId: user.id,
        email,
        tenantId: membership.tenant_id,
        workspaceId: membership.workspace_id,
        roles
    });
    return {
        token,
        tenantId: membership.tenant_id,
        workspaceId: membership.workspace_id
    };
}
async function ensureWorkspaceBootstrap(scope) {
    const existing = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["scopedQuery"])(scope, `select count(*)::text as count from workspace_agent_configs`);
    const count = Number(existing[0]?.count ?? '0');
    if (count > 0) {
        return;
    }
    const defaults = (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$agent$2d$catalog$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["listMarketplaceAgentCatalog"])().slice(0, 8);
    for (const agent of defaults){
        await (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["scopedQuery"])(scope, `insert into workspace_agent_configs (
        tenant_id, workspace_id, agent_id, enabled, autonomy_level, allowed_actions, capabilities,
        execution_type, department, description, monthly_budget, run_cost
      ) values ($1,$2,$3,true,$4,$5::text[],$6::text[],$7,$8,$9,$10,$11)
      on conflict (tenant_id, workspace_id, agent_id)
      do update set
        enabled = excluded.enabled,
        autonomy_level = excluded.autonomy_level,
        allowed_actions = excluded.allowed_actions,
        capabilities = excluded.capabilities,
        execution_type = excluded.execution_type,
        department = excluded.department,
        description = excluded.description,
        monthly_budget = excluded.monthly_budget,
        run_cost = excluded.run_cost,
        updated_at = now()`, [
            scope.tenantId,
            scope.workspaceId,
            agent.id,
            agent.autonomyLevel,
            [
                ...agent.capabilities
            ],
            [
                ...agent.capabilities
            ],
            agent.executionType,
            agent.department,
            agent.description,
            agent.monthlyBudget,
            agent.runCost
        ]);
        __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$budget$2d$governor$2f$src$2f$controller$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["budgetController"].configureBudget({
            engineId: agent.id,
            tenantId: scope.tenantId,
            workspaceId: scope.workspaceId,
            agentId: agent.id,
            monthlyCeiling: agent.monthlyBudget,
            currency: 'USD',
            warningThresholdPct: 0.8
        });
    }
}
async function loadWorkspaceAgents(scope) {
    await ensureWorkspaceBootstrap(scope);
    const rows = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["scopedQuery"])(scope, `select
      c.agent_id,
      c.enabled,
      c.autonomy_level,
      c.allowed_actions,
      c.capabilities,
      c.execution_type,
      c.department,
      c.description,
      c.monthly_budget,
      c.run_cost,
      coalesce(s.spent_budget, 0)::float8 as spent_budget,
      ex.status as last_status,
      ex.updated_at::text as last_execution_at
    from workspace_agent_configs c
    left join (
      select agent_id, sum(amount)::float8 as spent_budget
      from spend_records
      where date_trunc('month', created_at) = date_trunc('month', now())
      group by agent_id
    ) s on s.agent_id = c.agent_id
    left join lateral (
      select status, updated_at
      from execution_jobs ej
      where ej.agent_id = c.agent_id
      order by ej.updated_at desc
      limit 1
    ) ex on true
    order by c.agent_id asc`);
    return rows.map((row)=>{
        const catalog = (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$agent$2d$catalog$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["findMarketplaceAgent"])(row.agent_id);
        const monthlyBudget = Number(row.monthly_budget ?? catalog?.monthlyBudget ?? 0);
        const spentBudget = Number(row.spent_budget ?? 0);
        const burnForecast = Number((spentBudget / Math.max(new Date().getUTCDate(), 1) * 30).toFixed(2));
        let status = 'idle';
        if (row.last_status === 'running' || row.last_status === 'queued') {
            status = 'running';
        } else if (row.last_status === 'failed') {
            status = 'degraded';
        }
        return {
            id: row.agent_id,
            tenantId: scope.tenantId,
            workspaceId: scope.workspaceId,
            name: catalog?.name ?? row.agent_id,
            domain: catalog?.domain ?? 'infrastructure-core',
            department: row.department ?? catalog?.department ?? 'Infrastructure Core',
            description: row.description ?? catalog?.description ?? 'Workspace-scoped autonomous service.',
            autonomyLevel: Number(row.autonomy_level) ?? catalog?.autonomyLevel ?? 2,
            capabilities: row.capabilities ?? catalog?.capabilities ?? [],
            executionType: row.execution_type ?? catalog?.executionType ?? 'API',
            enabled: Boolean(row.enabled),
            allowedActions: row.allowed_actions ?? row.capabilities ?? catalog?.capabilities ?? [],
            status,
            monthlyBudget,
            spentBudget,
            burnForecast,
            lastExecutionAt: row.last_execution_at ?? undefined
        };
    });
}
async function loadWorkspaceGoals(scope) {
    const rows = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["scopedQuery"])(scope, `select id, agent_id, kpi, threshold, current_value, status, budget_limit, updated_at::text
     from goals
     order by updated_at desc
     limit 200`);
    return rows.map((row)=>{
        const parts = String(row.kpi ?? '').split(':');
        const title = parts.length >= 2 ? parts.slice(1, -1).join(':') || parts[1] : row.kpi;
        const owner = parts[0] ?? row.agent_id;
        return {
            id: row.id,
            title,
            ownerEngineId: owner,
            agentId: row.agent_id,
            targetValue: Number(row.threshold),
            currentValue: Number(row.current_value),
            status: row.status,
            budgetLimit: Number(row.budget_limit),
            updatedAt: row.updated_at
        };
    });
}
async function loadWorkspaceBudgets(scope) {
    const rows = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["scopedQuery"])(scope, `select
      b.agent_id,
      b.monthly_ceiling,
      b.warning_threshold_pct,
      b.currency,
      coalesce(s.spent_budget, 0)::float8 as spent_budget
    from budget_policies b
    left join (
      select agent_id, sum(amount)::float8 as spent_budget
      from spend_records
      where date_trunc('month', created_at) = date_trunc('month', now())
      group by agent_id
    ) s on s.agent_id = b.agent_id
    order by b.agent_id asc`);
    return rows.map((row)=>{
        const spent = Number(row.spent_budget ?? 0);
        return {
            agentId: row.agent_id,
            monthlyCeiling: Number(row.monthly_ceiling ?? 0),
            warningThresholdPct: Number(row.warning_threshold_pct ?? 0.8),
            currency: row.currency,
            spent,
            burnForecast: Number((spent / Math.max(new Date().getUTCDate(), 1) * 30).toFixed(2))
        };
    });
}
async function loadAuditEvents(scope) {
    const rows = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["scopedQuery"])(scope, `select id, agent_id, objective_id, action, status, risk_impact, created_at::text
     from audit_events
     order by created_at desc
     limit 200`);
    return rows.map((row)=>({
            id: row.id,
            agentId: row.agent_id,
            objectiveId: row.objective_id,
            action: row.action,
            status: row.status,
            riskImpact: Number(row.risk_impact),
            createdAt: row.created_at
        }));
}
async function loadWorkspaceStatus(scope) {
    const workspace = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["scopedQuery"])(scope, `select
      t.id as tenant_id,
      t.name as tenant_name,
      w.id as workspace_id,
      w.name as workspace_name,
      coalesce(s.plan, t.plan_tier, 'pro') as plan_tier
    from workspaces w
    join tenants t on t.id = w.tenant_id
    left join subscriptions s on s.tenant_id = w.tenant_id and s.workspace_id = w.id
    where w.tenant_id = $1 and w.id = $2
    limit 1`, [
        scope.tenantId,
        scope.workspaceId
    ]);
    const row = workspace[0];
    if (!row) {
        throw new ApiError(404, 'Workspace scope not found');
    }
    const agents = await loadWorkspaceAgents(scope);
    const budgets = await loadWorkspaceBudgets(scope);
    let autonomyMode = 'governed';
    const enabledAgents = agents.filter((agent)=>agent.enabled);
    if (enabledAgents.some((agent)=>agent.autonomyLevel >= 4)) {
        autonomyMode = 'autonomous';
    } else if (enabledAgents.length > 0 && enabledAgents.every((agent)=>agent.autonomyLevel <= 2)) {
        autonomyMode = 'restricted';
    }
    let budgetState = 'healthy';
    if (budgets.some((budget)=>budget.spent >= budget.monthlyCeiling)) {
        budgetState = 'critical';
    } else if (budgets.some((budget)=>budget.spent >= budget.monthlyCeiling * budget.warningThresholdPct)) {
        budgetState = 'warning';
    }
    return {
        tenantId: row.tenant_id,
        workspaceId: row.workspace_id,
        tenantName: row.tenant_name,
        workspaceName: row.workspace_name,
        planTier: row.plan_tier,
        autonomyMode,
        budgetState
    };
}
async function loadMarketplaceSelection(scope) {
    const rows = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["scopedQuery"])(scope, `select agent_id
     from workspace_agent_configs
     where enabled = true
     order by agent_id asc`);
    return rows.map((row)=>row.agent_id);
}
function assertToolkitCriticalityLevel(value) {
    switch(value){
        case 'critical':
        case 'high':
        case 'medium':
        case 'low':
            return value;
        default:
            throw new ApiError(400, 'level must be one of: critical, high, medium, low');
    }
}
async function loadToolkitCriticalityOverrides(scope, input) {
    const agentId = input?.agentId?.trim();
    const values = [];
    let where = '';
    if (agentId) {
        values.push(agentId);
        where = 'where agent_id = $1';
    }
    const rows = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["scopedQuery"])(scope, `select tenant_id, workspace_id, agent_id, toolkit_slug, level, updated_at::text, updated_by
     from toolkit_criticality_overrides
     ${where}
     order by agent_id asc, toolkit_slug asc`, values);
    return rows.map((row)=>({
            tenantId: row.tenant_id,
            workspaceId: row.workspace_id,
            agentId: row.agent_id,
            toolkitSlug: row.toolkit_slug,
            level: row.level,
            updatedAt: row.updated_at,
            updatedBy: row.updated_by ?? undefined
        }));
}
async function upsertToolkitCriticalityOverrideRecord(scope, input) {
    const agentId = input.agentId.trim();
    const toolkitSlug = input.toolkitSlug.trim();
    if (!agentId || !toolkitSlug) {
        throw new ApiError(400, 'agentId and toolkitSlug are required');
    }
    const level = assertToolkitCriticalityLevel(input.level.trim().toLowerCase());
    const updatedBy = input.updatedBy?.trim() || null;
    const rows = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["scopedQuery"])(scope, `insert into toolkit_criticality_overrides (
      tenant_id, workspace_id, agent_id, toolkit_slug, level, updated_by, updated_at
    ) values ($1, $2, $3, $4, $5, $6, now())
    on conflict (tenant_id, workspace_id, agent_id, toolkit_slug)
    do update set
      level = excluded.level,
      updated_by = excluded.updated_by,
      updated_at = now()
    returning tenant_id, workspace_id, agent_id, toolkit_slug, level, updated_at::text, updated_by`, [
        scope.tenantId,
        scope.workspaceId,
        agentId,
        toolkitSlug,
        level,
        updatedBy
    ]);
    const row = rows[0];
    if (!row) {
        throw new ApiError(500, 'Failed to persist toolkit criticality override');
    }
    return {
        tenantId: row.tenant_id,
        workspaceId: row.workspace_id,
        agentId: row.agent_id,
        toolkitSlug: row.toolkit_slug,
        level: row.level,
        updatedAt: row.updated_at,
        updatedBy: row.updated_by ?? undefined
    };
}
async function deleteToolkitCriticalityOverrideRecord(scope, input) {
    const agentId = input.agentId.trim();
    const toolkitSlug = input.toolkitSlug.trim();
    if (!agentId || !toolkitSlug) {
        throw new ApiError(400, 'agentId and toolkitSlug are required');
    }
    const rows = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["scopedQuery"])(scope, `delete from toolkit_criticality_overrides
     where tenant_id = $1 and workspace_id = $2 and agent_id = $3 and toolkit_slug = $4
     returning true as deleted`, [
        scope.tenantId,
        scope.workspaceId,
        agentId,
        toolkitSlug
    ]);
    return {
        deleted: Boolean(rows[0]?.deleted)
    };
}
async function ensureDefaultGoals(scope, preferredAgentIds) {
    const countRows = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["scopedQuery"])(scope, `select count(*)::text as count from goals`);
    const goalCount = Number(countRows[0]?.count ?? '0');
    if (goalCount > 0) {
        return;
    }
    const ids = (preferredAgentIds ?? await loadMarketplaceSelection(scope)).filter((value, index, list)=>list.indexOf(value) === index).slice(0, 4);
    for (const agentId of ids){
        const metadata = (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$agent$2d$catalog$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["findMarketplaceAgent"])(agentId);
        const target = metadata?.runCost ? Math.max(5, Math.round(metadata.runCost / 800)) : 10;
        const budget = metadata?.monthlyBudget ? Math.max(10_000, Math.round(metadata.monthlyBudget * 0.2)) : 75_000;
        __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$goal$2d$objective$2d$engine$2f$src$2f$controller$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["goalController"].createGoal({
            title: `Increase ${metadata?.name ?? agentId} throughput`,
            ownerEngineId: agentId,
            tenantId: scope.tenantId,
            workspaceId: scope.workspaceId,
            agentId,
            comparator: 'gte',
            targetValue: target,
            budgetCeiling: budget,
            escalationThresholdPct: 0.55
        });
    }
}
async function saveMarketplaceSelection(scope, requestedAgentIds) {
    const selected = requestedAgentIds.map((value)=>String(value).trim()).filter((value)=>value.length > 0).filter((value, index, list)=>list.indexOf(value) === index);
    if (selected.length === 0) {
        throw new ApiError(400, 'At least one agent must be selected');
    }
    const validMetadata = selected.map((agentId)=>{
        const metadata = (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$agent$2d$catalog$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["findMarketplaceAgent"])(agentId);
        if (!metadata) {
            throw new ApiError(400, `Unknown agent id: ${agentId}`);
        }
        return metadata;
    });
    const existingRows = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["scopedQuery"])(scope, `select agent_id from workspace_agent_configs`);
    const existing = new Set(existingRows.map((row)=>row.agent_id));
    const selectedSet = new Set(selected);
    for (const metadata of validMetadata){
        await (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["scopedQuery"])(scope, `insert into workspace_agent_configs (
        tenant_id, workspace_id, agent_id, enabled, autonomy_level, allowed_actions, capabilities,
        execution_type, department, description, monthly_budget, run_cost
      ) values ($1,$2,$3,true,$4,$5::text[],$6::text[],$7,$8,$9,$10,$11)
      on conflict (tenant_id, workspace_id, agent_id)
      do update set
        enabled = true,
        autonomy_level = excluded.autonomy_level,
        allowed_actions = excluded.allowed_actions,
        capabilities = excluded.capabilities,
        execution_type = excluded.execution_type,
        department = excluded.department,
        description = excluded.description,
        monthly_budget = excluded.monthly_budget,
        run_cost = excluded.run_cost,
        updated_at = now()`, [
            scope.tenantId,
            scope.workspaceId,
            metadata.id,
            metadata.autonomyLevel,
            [
                ...metadata.capabilities
            ],
            [
                ...metadata.capabilities
            ],
            metadata.executionType,
            metadata.department,
            metadata.description,
            metadata.monthlyBudget,
            metadata.runCost
        ]);
        __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$budget$2d$governor$2f$src$2f$controller$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["budgetController"].configureBudget({
            engineId: metadata.id,
            tenantId: scope.tenantId,
            workspaceId: scope.workspaceId,
            agentId: metadata.id,
            monthlyCeiling: metadata.monthlyBudget,
            currency: 'USD',
            warningThresholdPct: 0.8
        });
    }
    for (const row of existingRows){
        if (selectedSet.has(row.agent_id)) {
            continue;
        }
        await (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["scopedQuery"])(scope, `update workspace_agent_configs
       set enabled = false, updated_at = now()
       where tenant_id = $1 and workspace_id = $2 and agent_id = $3`, [
            scope.tenantId,
            scope.workspaceId,
            row.agent_id
        ]);
    }
    await ensureDefaultGoals(scope, selected);
    return loadMarketplaceSelection(scope);
}
async function updateWorkspaceAgent(scope, input) {
    const agentId = input.agentId.trim();
    if (!agentId) {
        throw new ApiError(400, 'agentId is required');
    }
    const existingRows = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["scopedQuery"])(scope, `select enabled, autonomy_level, allowed_actions
     from workspace_agent_configs
     where tenant_id = $1 and workspace_id = $2 and agent_id = $3
     limit 1`, [
        scope.tenantId,
        scope.workspaceId,
        agentId
    ]);
    const existing = existingRows[0];
    const metadata = (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$agent$2d$catalog$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["findMarketplaceAgent"])(agentId);
    if (!existing && !metadata) {
        throw new ApiError(404, `Agent ${agentId} is not available in marketplace`);
    }
    if (!existing && metadata) {
        await (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["scopedQuery"])(scope, `insert into workspace_agent_configs (
        tenant_id, workspace_id, agent_id, enabled, autonomy_level, allowed_actions, capabilities,
        execution_type, department, description, monthly_budget, run_cost
      ) values ($1,$2,$3,true,$4,$5::text[],$6::text[],$7,$8,$9,$10,$11)
      on conflict (tenant_id, workspace_id, agent_id) do nothing`, [
            scope.tenantId,
            scope.workspaceId,
            metadata.id,
            metadata.autonomyLevel,
            [
                ...metadata.capabilities
            ],
            [
                ...metadata.capabilities
            ],
            metadata.executionType,
            metadata.department,
            metadata.description,
            metadata.monthlyBudget,
            metadata.runCost
        ]);
    }
    const nextEnabled = typeof input.enabled === 'boolean' ? input.enabled : existing?.enabled ?? true;
    const nextAutonomy = input.autonomyLevel ?? existing?.autonomy_level ?? metadata?.autonomyLevel ?? 2;
    const nextActions = input.allowedActions && input.allowedActions.length > 0 ? input.allowedActions : existing?.allowed_actions ?? metadata?.capabilities ?? [];
    await (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["scopedQuery"])(scope, `update workspace_agent_configs
     set enabled = $4,
         autonomy_level = $5,
         allowed_actions = $6::text[],
         updated_at = now()
     where tenant_id = $1 and workspace_id = $2 and agent_id = $3`, [
        scope.tenantId,
        scope.workspaceId,
        agentId,
        nextEnabled,
        nextAutonomy,
        nextActions
    ]);
    const updated = await loadWorkspaceAgents(scope);
    const record = updated.find((item)=>item.id === agentId);
    if (!record) {
        throw new ApiError(404, 'Agent could not be loaded after update');
    }
    return record;
}
async function createWorkspaceGoal(scope, input) {
    const agentId = input.agentId.trim();
    const title = input.title.trim();
    if (!agentId || !title) {
        throw new ApiError(400, 'agentId and title are required');
    }
    const targetValue = Number(input.targetValue);
    const budgetLimit = Number(input.budgetLimit);
    if (!Number.isFinite(targetValue) || targetValue <= 0) {
        throw new ApiError(400, 'targetValue must be greater than 0');
    }
    if (!Number.isFinite(budgetLimit) || budgetLimit <= 0) {
        throw new ApiError(400, 'budgetLimit must be greater than 0');
    }
    const goal = __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$goal$2d$objective$2d$engine$2f$src$2f$controller$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["goalController"].createGoal({
        title,
        ownerEngineId: agentId,
        tenantId: scope.tenantId,
        workspaceId: scope.workspaceId,
        agentId,
        comparator: 'gte',
        targetValue,
        budgetCeiling: budgetLimit,
        escalationThresholdPct: 0.55
    });
    const allGoals = await loadWorkspaceGoals(scope);
    const created = allGoals.find((item)=>item.id === goal.id);
    if (!created) {
        throw new ApiError(500, 'Goal created but could not be read back');
    }
    return created;
}
async function updateWorkspaceGoal(scope, input) {
    const goalId = input.goalId.trim();
    if (!goalId) {
        throw new ApiError(400, 'goalId is required');
    }
    const existingRows = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["scopedQuery"])(scope, `select id, agent_id, kpi, threshold, current_value, status, budget_limit
     from goals
     where tenant_id = $1 and workspace_id = $2 and id = $3
     limit 1`, [
        scope.tenantId,
        scope.workspaceId,
        goalId
    ]);
    const existing = existingRows[0];
    if (!existing) {
        throw new ApiError(404, `Goal ${goalId} not found`);
    }
    const existingParts = String(existing.kpi ?? '').split(':');
    const ownerEngineId = existingParts[0] ?? existing.agent_id;
    const existingComparator = existingParts.length > 0 ? existingParts[existingParts.length - 1] : 'gte';
    const nextTitle = input.title?.trim() || (existingParts.length >= 2 ? existingParts.slice(1, -1).join(':') || existingParts[1] : existing.kpi);
    const nextKpi = `${ownerEngineId}:${nextTitle}:${existingComparator || 'gte'}`;
    const rows = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["scopedQuery"])(scope, `update goals
     set
       kpi = coalesce($4, kpi),
       threshold = coalesce($5, threshold),
       current_value = coalesce($6, current_value),
       budget_limit = coalesce($7, budget_limit),
       status = coalesce($8, status),
       updated_at = now()
     where tenant_id = $1 and workspace_id = $2 and id = $3
     returning id, agent_id, kpi, threshold, current_value, status, budget_limit, updated_at::text`, [
        scope.tenantId,
        scope.workspaceId,
        goalId,
        nextKpi,
        typeof input.targetValue === 'number' ? input.targetValue : null,
        typeof input.currentValue === 'number' ? input.currentValue : null,
        typeof input.budgetLimit === 'number' ? input.budgetLimit : null,
        input.status ?? null
    ]);
    const row = rows[0];
    if (!row) {
        throw new ApiError(500, `Goal ${goalId} could not be updated`);
    }
    const parts = String(row.kpi ?? '').split(':');
    const title = parts.length >= 2 ? parts.slice(1, -1).join(':') || parts[1] : row.kpi;
    const owner = parts[0] ?? row.agent_id;
    return {
        id: row.id,
        title,
        ownerEngineId: owner,
        agentId: row.agent_id,
        targetValue: Number(row.threshold),
        currentValue: Number(row.current_value),
        status: row.status,
        budgetLimit: Number(row.budget_limit),
        updatedAt: row.updated_at
    };
}
async function updateWorkspaceBudget(scope, input) {
    const agentId = input.agentId.trim();
    if (!agentId) {
        throw new ApiError(400, 'agentId is required');
    }
    const monthlyCeiling = Number(input.monthlyCeiling);
    if (!Number.isFinite(monthlyCeiling) || monthlyCeiling <= 0) {
        throw new ApiError(400, 'monthlyCeiling must be greater than 0');
    }
    const warningThresholdPct = typeof input.warningThresholdPct === 'number' ? input.warningThresholdPct : 0.8;
    __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$budget$2d$governor$2f$src$2f$controller$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["budgetController"].configureBudget({
        engineId: agentId,
        tenantId: scope.tenantId,
        workspaceId: scope.workspaceId,
        agentId,
        monthlyCeiling,
        currency: 'USD',
        warningThresholdPct
    });
    await (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["scopedQuery"])(scope, `update workspace_agent_configs
     set monthly_budget = $4, updated_at = now()
     where tenant_id = $1 and workspace_id = $2 and agent_id = $3`, [
        scope.tenantId,
        scope.workspaceId,
        agentId,
        monthlyCeiling
    ]);
    const budgets = await loadWorkspaceBudgets(scope);
    const budget = budgets.find((item)=>item.agentId === agentId);
    if (!budget) {
        throw new ApiError(404, `Budget for ${agentId} not found`);
    }
    return budget;
}
async function bootstrapWorkspaceSelection(scope, requestedAgentIds) {
    await saveMarketplaceSelection(scope, requestedAgentIds);
    await ensureDefaultGoals(scope, requestedAgentIds);
}
__turbopack_async_result__();
} catch(e) { __turbopack_async_result__(e); } }, false);}),
"[project]/services/infrastructure-core/browser-runtime/src/service.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

return __turbopack_context__.a(async (__turbopack_handle_async_dependencies__, __turbopack_async_result__) => { try {

__turbopack_context__.s([
    "BROWSER_RUNTIME_QUEUE_NAME",
    ()=>BROWSER_RUNTIME_QUEUE_NAME,
    "enqueueBrowserRuntimeJob",
    ()=>enqueueBrowserRuntimeJob,
    "getBrowserRuntimeJobSnapshot",
    ()=>getBrowserRuntimeJobSnapshot,
    "normalizeActionPlan",
    ()=>normalizeActionPlan,
    "shutdownBrowserRuntimeWorker",
    ()=>shutdownBrowserRuntimeWorker,
    "startBrowserRuntimeWorker",
    ()=>startBrowserRuntimeWorker
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$bullmq$40$5$2e$70$2e$1$2f$node_modules$2f$bullmq$2f$dist$2f$esm$2f$index$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__$3c$locals$3e$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/bullmq@5.70.1/node_modules/bullmq/dist/esm/index.js [app-route] (ecmascript) <locals>");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$bullmq$40$5$2e$70$2e$1$2f$node_modules$2f$bullmq$2f$dist$2f$esm$2f$classes$2f$queue$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/bullmq@5.70.1/node_modules/bullmq/dist/esm/classes/queue.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$bullmq$40$5$2e$70$2e$1$2f$node_modules$2f$bullmq$2f$dist$2f$esm$2f$classes$2f$worker$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/bullmq@5.70.1/node_modules/bullmq/dist/esm/classes/worker.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$ioredis$40$5$2e$9$2e$3$2f$node_modules$2f$ioredis$2f$built$2f$index$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/ioredis@5.9.3/node_modules/ioredis/built/index.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$externals$5d2f$playwright__$5b$external$5d$__$28$playwright$2c$__esm_import$2c$__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$playwright$40$1$2e$58$2e$2$2f$node_modules$2f$playwright$29$__ = __turbopack_context__.i("[externals]/playwright [external] (playwright, esm_import, [project]/node_modules/.pnpm/playwright@1.58.2/node_modules/playwright)");
var __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$budget$2d$governor$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/services/autonomy-control-layer/budget-governor/src/service.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$governance$2d$risk$2d$engine$2f$audit$2d$risk$2d$intelligence$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/services/governance-risk-engine/audit-risk-intelligence/src/service.ts [app-route] (ecmascript)");
var __turbopack_async_dependencies__ = __turbopack_handle_async_dependencies__([
    __TURBOPACK__imported__module__$5b$externals$5d2f$playwright__$5b$external$5d$__$28$playwright$2c$__esm_import$2c$__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$playwright$40$1$2e$58$2e$2$2f$node_modules$2f$playwright$29$__
]);
[__TURBOPACK__imported__module__$5b$externals$5d2f$playwright__$5b$external$5d$__$28$playwright$2c$__esm_import$2c$__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$playwright$40$1$2e$58$2e$2$2f$node_modules$2f$playwright$29$__] = __turbopack_async_dependencies__.then ? (await __turbopack_async_dependencies__)() : __turbopack_async_dependencies__;
;
;
;
;
;
const BROWSER_RUNTIME_QUEUE_NAME = 'browser-runtime-jobs';
let redis;
let queue;
let worker;
function strictRuntime() {
    return process.env.AI_OFFICE_ENFORCE_REAL_MODE === 'true';
}
function requireRedisUrl() {
    const value = process.env.REDIS_URL?.trim();
    if (!value) {
        throw new Error('REDIS_URL is required for browser-runtime worker');
    }
    return value;
}
function maxAllowedSteps() {
    const parsed = Number(process.env.BROWSER_RUNTIME_MAX_STEPS ?? 30);
    return Number.isFinite(parsed) && parsed > 0 ? Math.floor(parsed) : 30;
}
function nowIso() {
    return new Date().toISOString();
}
function engineIdOf(payload) {
    return payload.engineId ?? 'browser-runtime';
}
function agentIdOf(payload) {
    return payload.agentId ?? engineIdOf(payload);
}
function normalizeActionPlan(payload) {
    const configuredMaxSteps = Math.max(1, payload.maxSteps ?? maxAllowedSteps());
    const hardLimit = maxAllowedSteps();
    const limit = Math.min(configuredMaxSteps, hardLimit);
    if (payload.actions.length > hardLimit) {
        throw new Error(`Browser job exceeds max step limit (${hardLimit})`);
    }
    return payload.actions.slice(0, limit);
}
function ensureBudgetPolicy(payload) {
    const scope = {
        tenantId: payload.tenantId,
        workspaceId: payload.workspaceId,
        agentId: agentIdOf(payload)
    };
    if ((0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$budget$2d$governor$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getBudgetState"])(engineIdOf(payload), scope)) {
        return;
    }
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$budget$2d$governor$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["configureBudget"])({
        engineId: engineIdOf(payload),
        tenantId: payload.tenantId,
        workspaceId: payload.workspaceId,
        agentId: agentIdOf(payload),
        monthlyCeiling: Math.max(1, payload.maxBudget),
        currency: 'USD',
        warningThresholdPct: 0.85
    });
}
function requiredSelector(action) {
    if (!action.selector) {
        throw new Error(`Action ${action.type} requires selector`);
    }
    return action.selector;
}
function requiredUrl(action) {
    if (!action.url) {
        throw new Error(`Action ${action.type} requires url`);
    }
    return action.url;
}
async function appendLog(logs, message, hooks) {
    const line = `${nowIso()} ${message}`;
    logs.push(line);
    console.log(`[browser-runtime] ${line}`);
    if (hooks?.onLog) {
        await hooks.onLog(line);
    }
}
async function executeStep(input) {
    const timeout = input.action.timeoutMs ?? 30_000;
    switch(input.action.type){
        case 'goto':
            await input.page.goto(requiredUrl(input.action), {
                waitUntil: 'domcontentloaded',
                timeout
            });
            break;
        case 'click':
            await input.page.click(requiredSelector(input.action), {
                timeout
            });
            break;
        case 'fill':
            await input.page.fill(requiredSelector(input.action), input.action.value ?? '', {
                timeout
            });
            break;
        case 'wait_for':
            await input.page.waitForSelector(requiredSelector(input.action), {
                timeout
            });
            break;
        default:
            throw new Error(`Unsupported browser action ${input.action.type}`);
    }
    await appendLog(input.logs, `step=${input.index + 1} action=${input.action.type} status=ok`, input.hooks);
}
async function processBrowserJob(payload, hooks) {
    const logs = [];
    const actions = normalizeActionPlan(payload);
    ensureBudgetPolicy(payload);
    const scope = {
        tenantId: payload.tenantId,
        workspaceId: payload.workspaceId,
        agentId: agentIdOf(payload)
    };
    const engineId = engineIdOf(payload);
    const maxBudget = Math.max(1, payload.maxBudget);
    let spentBudget = 0;
    let executedSteps = 0;
    const browser = await __TURBOPACK__imported__module__$5b$externals$5d2f$playwright__$5b$external$5d$__$28$playwright$2c$__esm_import$2c$__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$playwright$40$1$2e$58$2e$2$2f$node_modules$2f$playwright$29$__["chromium"].launch({
        headless: true
    });
    const context = await browser.newContext();
    const page = await context.newPage();
    try {
        await appendLog(logs, `job-start objective=${payload.objectiveId}`, hooks);
        if (hooks?.onProgress) {
            await hooks.onProgress(0);
        }
        await page.goto(payload.startUrl, {
            waitUntil: 'domcontentloaded',
            timeout: 30_000
        });
        for (const [index, action] of actions.entries()){
            const cost = Math.max(0, action.cost);
            if (spentBudget + cost > maxBudget) {
                throw new Error(`Action budget exceeded before step ${index + 1}`);
            }
            const budgetDecision = (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$budget$2d$governor$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["checkBudget"])(engineId, cost, scope);
            if (!budgetDecision.allowed) {
                throw new Error(`Budget governor blocked step ${index + 1}: ${budgetDecision.reason}`);
            }
            await executeStep({
                job: payload,
                index,
                action,
                page,
                logs,
                hooks
            });
            (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$autonomy$2d$control$2d$layer$2f$budget$2d$governor$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["commitSpend"])({
                engineId,
                tenantId: payload.tenantId,
                workspaceId: payload.workspaceId,
                agentId: agentIdOf(payload),
                amount: cost,
                objectiveId: payload.objectiveId,
                note: `browser-runtime step ${index + 1} (${action.type})`
            });
            spentBudget += cost;
            executedSteps += 1;
            if (hooks?.onProgress) {
                const progress = Math.min(99, Math.floor(executedSteps / Math.max(actions.length, 1) * 100));
                await hooks.onProgress(progress);
            }
            await (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$governance$2d$risk$2d$engine$2f$audit$2d$risk$2d$intelligence$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["recordAuditEvent"])({
                objectiveId: payload.objectiveId,
                engineId,
                tenantId: payload.tenantId,
                workspaceId: payload.workspaceId,
                agentId: agentIdOf(payload),
                action: `browser_${action.type}`,
                status: 'success',
                riskImpact: 4
            });
        }
        await appendLog(logs, `job-complete steps=${executedSteps} budget=${spentBudget}`, hooks);
        if (hooks?.onProgress) {
            await hooks.onProgress(100);
        }
        return {
            successful: true,
            executedSteps,
            spentBudget,
            logs
        };
    } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        await appendLog(logs, `job-failed error=${message}`, hooks);
        await (0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$governance$2d$risk$2d$engine$2f$audit$2d$risk$2d$intelligence$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["recordAuditEvent"])({
            objectiveId: payload.objectiveId,
            engineId,
            tenantId: payload.tenantId,
            workspaceId: payload.workspaceId,
            agentId: agentIdOf(payload),
            action: 'browser_runtime_failed',
            status: 'failure',
            riskImpact: 22
        });
        if (hooks?.onProgress) {
            await hooks.onProgress(100);
        }
        return {
            successful: false,
            executedSteps,
            spentBudget,
            logs,
            error: message
        };
    } finally{
        await context.close();
        await browser.close();
    }
}
function requireQueue() {
    if (!queue) {
        throw new Error('Browser runtime queue is not initialized');
    }
    return queue;
}
async function startBrowserRuntimeWorker() {
    if (worker && queue && redis) {
        return;
    }
    if (strictRuntime()) {
        requireRedisUrl();
    }
    redis = new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$ioredis$40$5$2e$9$2e$3$2f$node_modules$2f$ioredis$2f$built$2f$index$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["default"](requireRedisUrl(), {
        maxRetriesPerRequest: null,
        enableReadyCheck: true
    });
    queue = new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$bullmq$40$5$2e$70$2e$1$2f$node_modules$2f$bullmq$2f$dist$2f$esm$2f$classes$2f$queue$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["Queue"](BROWSER_RUNTIME_QUEUE_NAME, {
        connection: redis
    });
    worker = new __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$bullmq$40$5$2e$70$2e$1$2f$node_modules$2f$bullmq$2f$dist$2f$esm$2f$classes$2f$worker$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["Worker"](BROWSER_RUNTIME_QUEUE_NAME, async (job)=>processBrowserJob(job.data, {
            onLog: async (line)=>{
                await job.log(line);
            },
            onProgress: async (progressPct)=>{
                await job.updateProgress(progressPct);
            }
        }), {
        connection: redis,
        concurrency: Math.max(1, Number(process.env.BROWSER_RUNTIME_CONCURRENCY ?? 2))
    });
}
async function enqueueBrowserRuntimeJob(payload) {
    const job = await requireQueue().add('browser-task', payload, {
        removeOnComplete: {
            age: 24 * 60 * 60,
            count: 2000
        },
        removeOnFail: {
            age: 24 * 60 * 60,
            count: 2000
        }
    });
    return job.id ?? `${payload.tenantId}:${payload.workspaceId}:${payload.objectiveId}`;
}
function normalizeProgress(progress) {
    if (typeof progress === 'number' && Number.isFinite(progress)) {
        return Math.max(0, Math.min(100, Math.floor(progress)));
    }
    if (progress && typeof progress === 'object' && 'progress' in progress && typeof progress.progress === 'number') {
        return Math.max(0, Math.min(100, Math.floor(progress.progress)));
    }
    return 0;
}
async function getBrowserRuntimeJobSnapshot(jobId) {
    const runtimeQueue = requireQueue();
    const job = await runtimeQueue.getJob(jobId);
    if (!job) {
        return undefined;
    }
    const state = await job.getState();
    const logPayload = await runtimeQueue.getJobLogs(jobId, 0, 500, true);
    return {
        id: jobId,
        state,
        progressPct: normalizeProgress(job.progress),
        logs: logPayload.logs,
        payload: job.data,
        result: job.returnvalue ?? undefined,
        failedReason: job.failedReason ?? undefined
    };
}
async function shutdownBrowserRuntimeWorker() {
    if (worker) {
        await worker.close();
        worker = undefined;
    }
    if (queue) {
        await queue.close();
        queue = undefined;
    }
    if (redis) {
        await redis.quit();
        redis = undefined;
    }
}
__turbopack_async_result__();
} catch(e) { __turbopack_async_result__(e); } }, false);}),
"[project]/services/infrastructure-core/browser-runtime/src/controller.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

return __turbopack_context__.a(async (__turbopack_handle_async_dependencies__, __turbopack_async_result__) => { try {

__turbopack_context__.s([
    "browserRuntimeController",
    ()=>browserRuntimeController
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$infrastructure$2d$core$2f$browser$2d$runtime$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/services/infrastructure-core/browser-runtime/src/service.ts [app-route] (ecmascript)");
var __turbopack_async_dependencies__ = __turbopack_handle_async_dependencies__([
    __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$infrastructure$2d$core$2f$browser$2d$runtime$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__
]);
[__TURBOPACK__imported__module__$5b$project$5d2f$services$2f$infrastructure$2d$core$2f$browser$2d$runtime$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__] = __turbopack_async_dependencies__.then ? (await __turbopack_async_dependencies__)() : __turbopack_async_dependencies__;
;
const browserRuntimeController = {
    startBrowserRuntimeWorker: __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$infrastructure$2d$core$2f$browser$2d$runtime$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["startBrowserRuntimeWorker"],
    shutdownBrowserRuntimeWorker: __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$infrastructure$2d$core$2f$browser$2d$runtime$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["shutdownBrowserRuntimeWorker"],
    getBrowserRuntimeJobSnapshot: (jobId)=>(0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$infrastructure$2d$core$2f$browser$2d$runtime$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["getBrowserRuntimeJobSnapshot"])(jobId),
    enqueueBrowserRuntimeJob: (payload)=>(0, __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$infrastructure$2d$core$2f$browser$2d$runtime$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["enqueueBrowserRuntimeJob"])(payload)
};
__turbopack_async_result__();
} catch(e) { __turbopack_async_result__(e); } }, false);}),
"[project]/services/governance-risk-engine/audit-risk-intelligence/src/controller.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "auditRiskController",
    ()=>auditRiskController
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$governance$2d$risk$2d$engine$2f$audit$2d$risk$2d$intelligence$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/services/governance-risk-engine/audit-risk-intelligence/src/service.ts [app-route] (ecmascript)");
;
const auditRiskController = {
    recordAuditEvent: __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$governance$2d$risk$2d$engine$2f$audit$2d$risk$2d$intelligence$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["recordAuditEvent"],
    listAuditEvents: __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$governance$2d$risk$2d$engine$2f$audit$2d$risk$2d$intelligence$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["listAuditEvents"],
    assessObjectiveRisk: __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$governance$2d$risk$2d$engine$2f$audit$2d$risk$2d$intelligence$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["assessObjectiveRisk"],
    configureImmutableAuditArchive: __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$governance$2d$risk$2d$engine$2f$audit$2d$risk$2d$intelligence$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["configureImmutableAuditArchive"],
    listImmutableAuditRecords: __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$governance$2d$risk$2d$engine$2f$audit$2d$risk$2d$intelligence$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["listImmutableAuditRecords"],
    verifyImmutableAuditChain: __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$governance$2d$risk$2d$engine$2f$audit$2d$risk$2d$intelligence$2f$src$2f$service$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["verifyImmutableAuditChain"]
};
}),
"[project]/apps/frontend/lib/backend/execution.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

return __turbopack_context__.a(async (__turbopack_handle_async_dependencies__, __turbopack_async_result__) => { try {

__turbopack_context__.s([
    "enqueueExecutionJob",
    ()=>enqueueExecutionJob,
    "listExecutionJobs",
    ()=>listExecutionJobs,
    "syncExecutionJob",
    ()=>syncExecutionJob
]);
var __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$crypto__$5b$external$5d$__$28$node$3a$crypto$2c$__cjs$29$__ = __turbopack_context__.i("[externals]/node:crypto [external] (node:crypto, cjs)");
var __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$infrastructure$2d$core$2f$browser$2d$runtime$2f$src$2f$controller$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/services/infrastructure-core/browser-runtime/src/controller.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$governance$2d$risk$2d$engine$2f$audit$2d$risk$2d$intelligence$2f$src$2f$controller$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/services/governance-risk-engine/audit-risk-intelligence/src/controller.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$operations$2d$finance$2d$engine$2f$saas$2d$billing$2d$core$2f$src$2f$controller$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/services/operations-finance-engine/saas-billing-core/src/controller.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$api$2d$core$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/apps/frontend/lib/backend/api-core.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/apps/frontend/lib/backend/db.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$bootstrap$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/apps/frontend/lib/backend/bootstrap.ts [app-route] (ecmascript)");
var __turbopack_async_dependencies__ = __turbopack_handle_async_dependencies__([
    __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$infrastructure$2d$core$2f$browser$2d$runtime$2f$src$2f$controller$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__,
    __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$api$2d$core$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__,
    __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__,
    __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$bootstrap$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__
]);
[__TURBOPACK__imported__module__$5b$project$5d2f$services$2f$infrastructure$2d$core$2f$browser$2d$runtime$2f$src$2f$controller$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$api$2d$core$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$bootstrap$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__] = __turbopack_async_dependencies__.then ? (await __turbopack_async_dependencies__)() : __turbopack_async_dependencies__;
;
;
;
;
;
;
;
function nowIso() {
    return new Date().toISOString();
}
function defaultBrowserStartUrl() {
    const configured = process.env.BROWSER_RUNTIME_DEFAULT_START_URL?.trim();
    if (configured) {
        return configured;
    }
    return 'about:blank';
}
function urlFromPrompt(prompt) {
    const match = prompt.match(/https?:\/\/[^\s]+/i);
    if (match?.[0]) {
        return match[0];
    }
    return defaultBrowserStartUrl();
}
function statusFromSnapshotState(state, successful) {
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
async function rowToRecord(scope, row, logs) {
    const spendRows = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["scopedQuery"])(scope, `select coalesce(sum(amount), 0)::float8 as spent
     from spend_records
     where objective_id = $1`, [
        row.objective_id
    ]);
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
        logs: logs ?? []
    };
}
async function enqueueExecutionJob(input) {
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$bootstrap$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["initializeBackendRuntime"])();
    const agentId = input.agentId.trim();
    const prompt = input.prompt.trim();
    if (!agentId || !prompt) {
        throw new __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$api$2d$core$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["ApiError"](400, 'agentId and prompt are required');
    }
    const agentRows = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["scopedQuery"])(input.scope, `select agent_id, enabled, run_cost, monthly_budget, execution_type
     from workspace_agent_configs
     where tenant_id = $1 and workspace_id = $2 and agent_id = $3
     limit 1`, [
        input.scope.tenantId,
        input.scope.workspaceId,
        agentId
    ]);
    const agent = agentRows[0];
    if (!agent || !agent.enabled) {
        throw new __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$api$2d$core$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["ApiError"](400, `Agent ${agentId} is not enabled in this workspace`);
    }
    const objectiveId = `objective-${(0, __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$crypto__$5b$external$5d$__$28$node$3a$crypto$2c$__cjs$29$__["randomUUID"])()}`;
    const runCost = Number(agent.run_cost ?? 0);
    const monthlyBudget = Number(agent.monthly_budget ?? 0);
    const startUrl = urlFromPrompt(prompt);
    const baseCost = Math.max(1, Math.floor(runCost > 0 ? runCost / 3 : 500));
    const quota = __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$operations$2d$finance$2d$engine$2f$saas$2d$billing$2d$core$2f$src$2f$controller$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["saasBillingCoreController"].enforceQuotaWithBudgetGovernor({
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
        throw new __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$api$2d$core$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["ApiError"](402, quota.reason);
    }
    await __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$infrastructure$2d$core$2f$browser$2d$runtime$2f$src$2f$controller$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["browserRuntimeController"].startBrowserRuntimeWorker();
    const queueJobId = await __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$infrastructure$2d$core$2f$browser$2d$runtime$2f$src$2f$controller$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["browserRuntimeController"].enqueueBrowserRuntimeJob({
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
    const id = `exec-${(0, __TURBOPACK__imported__module__$5b$externals$5d2f$node$3a$crypto__$5b$external$5d$__$28$node$3a$crypto$2c$__cjs$29$__["randomUUID"])()}`;
    const timestamp = nowIso();
    await (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["scopedQuery"])(input.scope, `insert into execution_jobs (
      id, tenant_id, workspace_id, agent_id, objective_id, prompt, execution_type, queue_job_id,
      status, run_cost, spent_budget, progress_pct, created_at, updated_at
    ) values ($1,$2,$3,$4,$5,$6,$7,$8,'queued',$9,0,0,$10,$10)`, [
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
    ]);
    await __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$governance$2d$risk$2d$engine$2f$audit$2d$risk$2d$intelligence$2f$src$2f$controller$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["auditRiskController"].recordAuditEvent({
        objectiveId,
        engineId: agentId,
        tenantId: input.scope.tenantId,
        workspaceId: input.scope.workspaceId,
        agentId,
        action: 'execution_job_queued',
        status: 'success',
        riskImpact: 4
    });
    const rows = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["scopedQuery"])(input.scope, `select
      id, tenant_id, workspace_id, agent_id, objective_id, prompt, execution_type, queue_job_id,
      status, run_cost, spent_budget, progress_pct, error_message, result_payload, created_at::text, updated_at::text
     from execution_jobs
     where tenant_id = $1 and workspace_id = $2 and id = $3
     limit 1`, [
        input.scope.tenantId,
        input.scope.workspaceId,
        id
    ]);
    const row = rows[0];
    if (!row) {
        throw new __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$api$2d$core$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["ApiError"](500, 'Execution job was queued but not persisted');
    }
    return rowToRecord(input.scope, row);
}
async function syncExecutionJob(scope, jobId) {
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$bootstrap$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["initializeBackendRuntime"])();
    const rows = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["scopedQuery"])(scope, `select
      id, tenant_id, workspace_id, agent_id, objective_id, prompt, execution_type, queue_job_id,
      status, run_cost, spent_budget, progress_pct, error_message, result_payload, created_at::text, updated_at::text
     from execution_jobs
     where tenant_id = $1 and workspace_id = $2 and id = $3
     limit 1`, [
        scope.tenantId,
        scope.workspaceId,
        jobId
    ]);
    const row = rows[0];
    if (!row) {
        return undefined;
    }
    let nextStatus = row.status;
    let nextProgress = Number(row.progress_pct);
    let nextError = row.error_message;
    let nextResult = row.result_payload;
    let logs = [];
    if (row.queue_job_id) {
        await __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$infrastructure$2d$core$2f$browser$2d$runtime$2f$src$2f$controller$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["browserRuntimeController"].startBrowserRuntimeWorker();
        const snapshot = await __TURBOPACK__imported__module__$5b$project$5d2f$services$2f$infrastructure$2d$core$2f$browser$2d$runtime$2f$src$2f$controller$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["browserRuntimeController"].getBrowserRuntimeJobSnapshot(row.queue_job_id);
        if (snapshot) {
            nextStatus = statusFromSnapshotState(snapshot.state, snapshot.result?.successful);
            nextProgress = Math.max(nextProgress, Number(snapshot.progressPct ?? 0));
            nextError = snapshot.failedReason ?? snapshot.result?.error ?? nextError;
            nextResult = snapshot.result ?? nextResult;
            logs = [
                ...snapshot.logs
            ];
        }
    }
    const spendRows = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["scopedQuery"])(scope, `select coalesce(sum(amount), 0)::float8 as spent
     from spend_records
     where objective_id = $1`, [
        row.objective_id
    ]);
    const spentBudget = Number(spendRows[0]?.spent ?? row.spent_budget ?? 0);
    const currentResultJson = JSON.stringify(row.result_payload ?? null);
    const nextResultJson = JSON.stringify(nextResult ?? null);
    if (nextStatus !== row.status || nextProgress !== Number(row.progress_pct) || spentBudget !== Number(row.spent_budget) || nextError !== row.error_message || nextResultJson !== currentResultJson) {
        await (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["scopedQuery"])(scope, `update execution_jobs
       set status = $4,
           progress_pct = $5,
           spent_budget = $6,
           error_message = $7,
           result_payload = $8,
           updated_at = now()
       where tenant_id = $1 and workspace_id = $2 and id = $3`, [
            scope.tenantId,
            scope.workspaceId,
            jobId,
            nextStatus,
            nextProgress,
            spentBudget,
            nextError ?? null,
            nextResult ?? null
        ]);
    }
    return rowToRecord(scope, {
        ...row,
        status: nextStatus,
        progress_pct: nextProgress,
        spent_budget: spentBudget,
        error_message: nextError,
        result_payload: nextResult,
        updated_at: nowIso()
    }, logs);
}
async function listExecutionJobs(scope) {
    const rows = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$db$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["scopedQuery"])(scope, `select
      id, tenant_id, workspace_id, agent_id, objective_id, prompt, execution_type, queue_job_id,
      status, run_cost, spent_budget, progress_pct, error_message, result_payload, created_at::text, updated_at::text
     from execution_jobs
     where tenant_id = $1 and workspace_id = $2
     order by updated_at desc
     limit 120`, [
        scope.tenantId,
        scope.workspaceId
    ]);
    const records = [];
    for (const row of rows){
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
__turbopack_async_result__();
} catch(e) { __turbopack_async_result__(e); } }, false);}),
"[externals]/next/dist/server/app-render/after-task-async-storage.external.js [external] (next/dist/server/app-render/after-task-async-storage.external.js, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("next/dist/server/app-render/after-task-async-storage.external.js", () => require("next/dist/server/app-render/after-task-async-storage.external.js"));

module.exports = mod;
}),
"[project]/apps/frontend/lib/backend/http.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

return __turbopack_context__.a(async (__turbopack_handle_async_dependencies__, __turbopack_async_result__) => { try {

__turbopack_context__.s([
    "errorJson",
    ()=>errorJson,
    "okJson",
    ()=>okJson,
    "parseJsonBody",
    ()=>parseJsonBody
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/next@16.1.6_@babel+core@7.29.0_@opentelemetry+api@1.9.0_react-dom@19.2.4_react@19.2.4__react@19.2.4/node_modules/next/server.js [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$api$2d$core$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/apps/frontend/lib/backend/api-core.ts [app-route] (ecmascript)");
var __turbopack_async_dependencies__ = __turbopack_handle_async_dependencies__([
    __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$api$2d$core$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__
]);
[__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$api$2d$core$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__] = __turbopack_async_dependencies__.then ? (await __turbopack_async_dependencies__)() : __turbopack_async_dependencies__;
;
;
function okJson(payload, status = 200) {
    return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json(payload, {
        status,
        headers: {
            'cache-control': 'no-store'
        }
    });
}
function errorJson(error) {
    if (error instanceof __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$api$2d$core$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["ApiError"]) {
        return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            message: error.message,
            status: error.status,
            details: error.details
        }, {
            status: error.status,
            headers: {
                'cache-control': 'no-store'
            }
        });
    }
    const message = error instanceof Error ? error.message : 'Internal server error';
    if (message.toLowerCase().includes('missing authentication token')) {
        return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            message,
            status: 401
        }, {
            status: 401,
            headers: {
                'cache-control': 'no-store'
            }
        });
    }
    if (message.includes('ETIMEDOUT') || message.includes('ECONNREFUSED') || message.includes('ENETUNREACH') || message.toLowerCase().includes('self-signed certificate')) {
        return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            message: `Database connectivity failure: ${message}`,
            status: 503
        }, {
            status: 503,
            headers: {
                'cache-control': 'no-store'
            }
        });
    }
    if (message.includes('Tenant or user not found') || message.toLowerCase().includes('password authentication failed')) {
        return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
            message: `Database authentication failure: ${message}. Check DATABASE_URL username/password/pooler host.`,
            status: 503
        }, {
            status: 503,
            headers: {
                'cache-control': 'no-store'
            }
        });
    }
    return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$server$2e$js__$5b$app$2d$route$5d$__$28$ecmascript$29$__["NextResponse"].json({
        message,
        status: 500
    }, {
        status: 500,
        headers: {
            'cache-control': 'no-store'
        }
    });
}
function parseJsonBody(value) {
    if (!value || typeof value !== 'object') {
        throw new __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$api$2d$core$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["ApiError"](400, 'Invalid JSON body');
    }
    return value;
}
__turbopack_async_result__();
} catch(e) { __turbopack_async_result__(e); } }, false);}),
"[project]/apps/frontend/app/api/v1/execution/jobs/[jobId]/stream/route.ts [app-route] (ecmascript)", ((__turbopack_context__) => {
"use strict";

return __turbopack_context__.a(async (__turbopack_handle_async_dependencies__, __turbopack_async_result__) => { try {

__turbopack_context__.s([
    "GET",
    ()=>GET,
    "dynamic",
    ()=>dynamic,
    "runtime",
    ()=>runtime
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$api$2d$core$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/apps/frontend/lib/backend/api-core.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$execution$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/apps/frontend/lib/backend/execution.ts [app-route] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$http$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/apps/frontend/lib/backend/http.ts [app-route] (ecmascript)");
var __turbopack_async_dependencies__ = __turbopack_handle_async_dependencies__([
    __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$api$2d$core$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__,
    __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$execution$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__,
    __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$http$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__
]);
[__TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$api$2d$core$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$execution$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$http$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__] = __turbopack_async_dependencies__.then ? (await __turbopack_async_dependencies__)() : __turbopack_async_dependencies__;
;
;
;
const runtime = 'nodejs';
const dynamic = 'force-dynamic';
function sleep(ms) {
    return new Promise((resolve)=>{
        setTimeout(resolve, ms);
    });
}
async function GET(request, context) {
    try {
        const auth = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$api$2d$core$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["authorizeRequest"])(request, '/v1/execution/jobs', 'GET');
        if (!auth) {
            throw new __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$api$2d$core$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["ApiError"](401, 'Unauthorized');
        }
        const scope = (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$api$2d$core$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["scopeFromAuth"])(auth);
        const { jobId } = await context.params;
        const encoder = new TextEncoder();
        let cancelled = false;
        const stream = new ReadableStream({
            async start (controller) {
                const emit = (event, payload)=>{
                    controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`));
                };
                emit('open', {
                    jobId,
                    timestamp: new Date().toISOString()
                });
                for(let attempt = 0; attempt < 180 && !cancelled; attempt += 1){
                    const job = await (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$execution$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["syncExecutionJob"])(scope, jobId);
                    if (!job) {
                        emit('error', {
                            message: `Execution job ${jobId} not found`
                        });
                        break;
                    }
                    emit('job', job);
                    if (job.status === 'completed' || job.status === 'failed') {
                        emit('end', {
                            status: job.status
                        });
                        break;
                    }
                    await sleep(1000);
                }
                controller.close();
            },
            cancel () {
                cancelled = true;
            }
        });
        return new Response(stream, {
            headers: {
                'content-type': 'text/event-stream',
                'cache-control': 'no-cache, no-transform',
                connection: 'keep-alive'
            }
        });
    } catch (error) {
        return (0, __TURBOPACK__imported__module__$5b$project$5d2f$apps$2f$frontend$2f$lib$2f$backend$2f$http$2e$ts__$5b$app$2d$route$5d$__$28$ecmascript$29$__["errorJson"])(error);
    }
}
__turbopack_async_result__();
} catch(e) { __turbopack_async_result__(e); } }, false);}),
];

//# sourceMappingURL=%5Broot-of-the-server%5D__98bd7988._.js.map