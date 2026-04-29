# Architectural Decision Records

## ADR-001 — PDF generation is client-side only
**Date**: 2026-04-15
**Decision**: Use `@react-pdf/renderer` in the browser, not Puppeteer on the server.
**Reason**: Puppeteer requires a ~300MB headless Chrome binary, is slow to cold-start, and complicates Railway deployment. `@react-pdf/renderer` is pure JS, works anywhere, and is production-safe.
**Trade-off**: Slightly less pixel-perfect than a screenshot-based PDF. Accepted for beta.

## ADR-002 — Server uses Supabase Admin (service-role) client
**Date**: 2026-04-15
**Decision**: All server-side DB writes use the Supabase Admin client, bypassing RLS. `verifyJWT` middleware is the auth boundary.
**Reason**: Enables clean multi-step transactions, avoids JWT forwarding complexity, gives full control over access logic.
**Trade-off**: Requires all access control to be handled in Express middleware — cannot rely on RLS as a fallback. Mitigated by thorough middleware unit tests.

## ADR-003 — Plan generation is synchronous (no job queue)
**Date**: 2026-04-15
**Decision**: Plan generation is a standard HTTP POST that waits for the Anthropic response (~5–15s). No job queue (BullMQ/Redis) for Phase 1-2.
**Reason**: Adds significant operational complexity for a beta with low concurrency.
**Escalation path**: Add BullMQ + Redis on Railway if Railway's 60s request timeout trips, or if concurrency causes API rate-limit errors.

## ADR-004 — Plan versioning from day one
**Date**: 2026-04-15
**Decision**: Each `POST /generate` creates a new `plans` row with `version++` and `is_current = true`. Previous plan set to `is_current = false`.
**Reason**: Retrofitting version history after launch is painful and lossy. Building it upfront costs one extra column and a small migration step.

## ADR-005 — Deployment: Vercel + Railway
**Date**: 2026-04-15
**Decision**: Frontend on Vercel (static SPA), backend Express API on Railway.
**Reason**: Best DX for this stack, good free tiers for beta, well-documented CORS setup. Vercel handles CDN and SSL for the SPA automatically.
