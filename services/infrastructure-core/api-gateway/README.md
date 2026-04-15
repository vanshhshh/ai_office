# api-gateway

Tenant-aware API gateway with JWT claim middleware enforcement.

## Responsibilities
- Authenticate bearer JWT tokens
- Validate tenant/workspace claim scope per request
- Enforce route-level role requirements
- Forward scoped identity headers downstream
