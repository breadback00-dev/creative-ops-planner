# Bug Log

Track root causes and fixes here to avoid re-solving the same problem.

## Format
**Date | Bug | Root cause | Fix**

---

**2026-04-16 | SSE JWT in URL query param | EventSource API doesn't support custom headers | Phase 2: replace with `fetch()` + `ReadableStream` before production. Tracked in `client/src/api/plans.ts` `openGenerateStream`.**
