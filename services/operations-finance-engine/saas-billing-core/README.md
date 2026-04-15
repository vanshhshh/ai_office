# saas-billing-core

Multi-tenant SaaS billing and metering core for AI Office OS.

## Responsibilities
- Tenant subscription lifecycle and plan metadata
- Usage metering (tokens, API calls, ad spend, storage, external integrations)
- Plan-limit enforcement and hard throttling
- Overage estimation and bill preview generation
- Stripe customer identity linkage (provider-agnostic adapter point)
