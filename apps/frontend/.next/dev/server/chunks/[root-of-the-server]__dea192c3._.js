module.exports = [
"[externals]/next/dist/server/app-render/work-async-storage.external.js [external] (next/dist/server/app-render/work-async-storage.external.js, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("next/dist/server/app-render/work-async-storage.external.js", () => require("next/dist/server/app-render/work-async-storage.external.js"));

module.exports = mod;
}),
"[externals]/next/dist/server/app-render/work-unit-async-storage.external.js [external] (next/dist/server/app-render/work-unit-async-storage.external.js, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("next/dist/server/app-render/work-unit-async-storage.external.js", () => require("next/dist/server/app-render/work-unit-async-storage.external.js"));

module.exports = mod;
}),
"[externals]/next/dist/server/lib/incremental-cache/tags-manifest.external.js [external] (next/dist/server/lib/incremental-cache/tags-manifest.external.js, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("next/dist/server/lib/incremental-cache/tags-manifest.external.js", () => require("next/dist/server/lib/incremental-cache/tags-manifest.external.js"));

module.exports = mod;
}),
"[externals]/next/dist/server/app-render/after-task-async-storage.external.js [external] (next/dist/server/app-render/after-task-async-storage.external.js, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("next/dist/server/app-render/after-task-async-storage.external.js", () => require("next/dist/server/app-render/after-task-async-storage.external.js"));

module.exports = mod;
}),
"[externals]/node:async_hooks [external] (node:async_hooks, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("node:async_hooks", () => require("node:async_hooks"));

module.exports = mod;
}),
"[externals]/next/dist/compiled/next-server/app-page-turbo.runtime.dev.js [external] (next/dist/compiled/next-server/app-page-turbo.runtime.dev.js, cjs)", ((__turbopack_context__, module, exports) => {

const mod = __turbopack_context__.x("next/dist/compiled/next-server/app-page-turbo.runtime.dev.js", () => require("next/dist/compiled/next-server/app-page-turbo.runtime.dev.js"));

module.exports = mod;
}),
"[project]/apps/frontend/proxy.ts [middleware] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "config",
    ()=>config,
    "proxy",
    ()=>proxy
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$server$2e$js__$5b$middleware$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/.pnpm/next@16.1.6_@babel+core@7.29.0_@opentelemetry+api@1.9.0_react-dom@19.2.4_react@19.2.4__react@19.2.4/node_modules/next/server.js [middleware] (ecmascript)");
;
const PUBLIC_PATHS = new Set([
    '/',
    '/auth',
    '/onboarding',
    '/marketplace'
]);
const PROTECTED_PREFIXES = [
    '/control-plane',
    '/settings'
];
const LEGACY_PROTECTED_PREFIXES = [
    '/dashboard',
    '/analytics',
    '/autonomy-control',
    '/agents'
];
function decodeBase64Url(value) {
    try {
        const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
        const padded = normalized + '='.repeat((4 - normalized.length % 4) % 4);
        return atob(padded);
    } catch  {
        return undefined;
    }
}
function getJwtClaims(token) {
    if (!token) {
        return undefined;
    }
    const parts = token.split('.');
    if (parts.length < 2) {
        return undefined;
    }
    const payload = decodeBase64Url(parts[1] ?? '');
    if (!payload) {
        return undefined;
    }
    try {
        return JSON.parse(payload);
    } catch  {
        return undefined;
    }
}
function getToken(request) {
    return request.cookies.get('ao_auth_token')?.value ?? request.headers.get('authorization')?.replace(/^Bearer\s+/i, '') ?? undefined;
}
function isProtectedPath(pathname) {
    for (const prefix of PROTECTED_PREFIXES){
        if (pathname === prefix || pathname.startsWith(`${prefix}/`)) {
            return true;
        }
    }
    for (const prefix of LEGACY_PROTECTED_PREFIXES){
        if (pathname === prefix || pathname.startsWith(`${prefix}/`)) {
            return true;
        }
    }
    return false;
}
function getTenantId(request, claims) {
    const fromClaims = (typeof claims?.tenantId === 'string' ? claims.tenantId : undefined) ?? (typeof claims?.tenant_id === 'string' ? claims.tenant_id : undefined);
    return fromClaims ?? request.cookies.get('ao_tenant_id')?.value ?? '';
}
function getWorkspaceId(request, claims) {
    const fromClaims = (typeof claims?.workspaceId === 'string' ? claims.workspaceId : undefined) ?? (typeof claims?.workspace_id === 'string' ? claims.workspace_id : undefined);
    return fromClaims ?? request.cookies.get('ao_workspace_id')?.value ?? '';
}
function proxy(request) {
    const { pathname } = request.nextUrl;
    const token = getToken(request);
    const claims = getJwtClaims(token);
    const isProtected = isProtectedPath(pathname);
    if (isProtected && !token) {
        const redirectUrl = request.nextUrl.clone();
        redirectUrl.pathname = '/auth';
        redirectUrl.searchParams.set('mode', 'login');
        redirectUrl.searchParams.set('next', pathname);
        return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$server$2e$js__$5b$middleware$5d$__$28$ecmascript$29$__["NextResponse"].redirect(redirectUrl);
    }
    if (PUBLIC_PATHS.has(pathname) && (pathname === '/auth' || pathname === '/onboarding') && token) {
        const redirectUrl = request.nextUrl.clone();
        redirectUrl.pathname = '/control-plane/dashboard';
        return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$server$2e$js__$5b$middleware$5d$__$28$ecmascript$29$__["NextResponse"].redirect(redirectUrl);
    }
    const tenantId = getTenantId(request, claims);
    const workspaceId = getWorkspaceId(request, claims);
    if (isProtected && (!tenantId || !workspaceId)) {
        const redirectUrl = request.nextUrl.clone();
        redirectUrl.pathname = '/auth';
        redirectUrl.searchParams.set('mode', 'login');
        redirectUrl.searchParams.set('next', pathname);
        redirectUrl.searchParams.set('reason', 'missing_scope');
        return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$server$2e$js__$5b$middleware$5d$__$28$ecmascript$29$__["NextResponse"].redirect(redirectUrl);
    }
    const requestHeaders = new Headers(request.headers);
    if (tenantId) {
        requestHeaders.set('x-tenant-id', tenantId);
    }
    if (workspaceId) {
        requestHeaders.set('x-workspace-id', workspaceId);
    }
    if (typeof claims?.sub === 'string') {
        requestHeaders.set('x-user-id', claims.sub);
    }
    return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f2e$pnpm$2f$next$40$16$2e$1$2e$6_$40$babel$2b$core$40$7$2e$29$2e$0_$40$opentelemetry$2b$api$40$1$2e$9$2e$0_react$2d$dom$40$19$2e$2$2e$4_react$40$19$2e$2$2e$4_$5f$react$40$19$2e$2$2e$4$2f$node_modules$2f$next$2f$server$2e$js__$5b$middleware$5d$__$28$ecmascript$29$__["NextResponse"].next({
        request: {
            headers: requestHeaders
        }
    });
}
const config = {
    matcher: [
        '/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)'
    ]
};
}),
];

//# sourceMappingURL=%5Broot-of-the-server%5D__dea192c3._.js.map