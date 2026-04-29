# CreativeOps — Session Prompt

Use this prompt at the start of every new session (after /clear).

---

## Context

Read `creativeops_SUMMARY.md` and `CLAUDE.md` before doing anything else.

This is **CreativeOps** — a production-quality AI project planning tool for creative agencies.
It is not a prototype. Target users are real agencies in beta testing.

Monorepo at: `C:/Users/OYE/Documents/Art of Issues/Projects/24_creativeops/`

Stack: React + Vite + Tailwind (Vercel) / Express + TypeScript (Railway) / Supabase (auth + Postgres) / Anthropic `claude-sonnet-4-6`

## Quality bar (non-negotiable)

- Every route has error handling. No unhandled promise rejections.
- TypeScript strict mode — no `any` unless explicitly justified with a comment.
- All navigation uses `<LinkButton>` (not `<Button as={Link}>`). See CLAUDE.md gotchas.
- Route handlers in `tasks.ts`, `questions.ts`, `risks.ts` use FULL paths — never short wildcard paths. See CLAUDE.md gotchas.
- All client-side data fetching goes through TanStack Query hooks in `client/src/api/`. No direct fetch calls in components.
- Kanban drag operations use optimistic updates via `useMutation` + `onMutate`.
- `@react-pdf/renderer` is always lazy-loaded with `React.lazy`.

## How to work on this project

**New feature:**
1. Check `packages/shared/src/types.ts` — add/update types if needed
2. Implement server route in `server/src/routes/`
3. Write the TanStack Query hook in `client/src/api/`
4. Build the UI component
5. Wire the component to the hook
6. Test end-to-end

**Bug fix:**
1. Read the failing file and the relevant service
2. Check `docs/bugs.md` for prior art
3. Fix the narrowest possible scope
4. Add root cause to `docs/bugs.md`

**After each completed unit:**
- Update `creativeops_SUMMARY.md` with current milestone state
- Append session summary to `creativeops_LOG.md`
- Commit

## What you must never do

- Add an `as` prop to the `Button` component — use `LinkButton` instead
- Use short route paths like `router.put('/:id')` — always use full paths like `router.put('/tasks/:id')`
- Write TypeScript interfaces outside `packages/shared/src/types.ts` — they go there
- Use the Supabase client directly in server routes — always use `supabaseAdmin` via services
- Import `@react-pdf/renderer` at the top level — always lazy import

## Current phase

Check `creativeops_SUMMARY.md` for current phase status and checklist.
