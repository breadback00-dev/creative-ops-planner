# CreativeOps — Session Log

## 2026-04-15 — Session 1

**What was set up:**
- Full monorepo scaffold (root package.json with npm workspaces)
- `packages/shared` with all TypeScript interfaces
- `client/` — Vite + React + Tailwind + React Router + TanStack Query
  - All API query hooks (projects, tasks, questions, risks, plans, org)
  - UI primitives: Button, Input, Textarea, Badge, Modal, Spinner
  - Layout: AppShell, Sidebar, Topbar
  - Pages: Login, Signup, AuthCallback, Onboarding, Dashboard, NewProject, Project (stub), Settings (stub), Demo (stub)
  - Auth hook `useAuth.ts` with session management and JWT refresh
  - Router with ProtectedRoute + AuthRoute guards
- `server/` — Express + TypeScript
  - All routes: auth, projects (incl. /generate), tasks, questions, risks, org
  - Services: anthropic.ts, planParser.ts (Zod), planPersist.ts (atomic insert)
  - Middleware: verifyJWT, errorHandler
  - Zod env validation on startup
- Supabase: `001_initial_schema.sql` (9 tables, all indexes, RLS policies, triggers, `handle_new_user()` function)
- `supabase/seed.sql` — realistic Meridian brand refresh demo project with tasks, questions, risks

**What's next:**
- npm install + .env setup + Supabase project creation → Phase 1 gate
- Phase 2: Brief intake → AI plan generation → plan display UI

## 2026-04-16 — Session 2 (audit)

**Bugs found and fixed:**
1. Route mounting conflict — `tasksRouter`, `questionsRouter`, `risksRouter` had short paths (`/:id`) that matched wildcard at `/api/v1`. Fixed: all routes now use full paths (`/tasks/:id`, `/questions/:id`, `/risks/:id`). `routes/index.ts` simplified to single clean mount pattern.
2. `Button as={Link}` — `Button` doesn't support polymorphic `as` prop. Created `LinkButton` component (`components/ui/LinkButton.tsx`), updated `DashboardPage.tsx`.
3. SSE JWT in URL — tracked in `docs/bugs.md`, comment added to `plans.ts`. Fix deferred to Phase 2.

**Playbook gaps closed:**
- `.claude/settings.json` created with PostToolUse prettier hook + pre-allowed permissions + deny rules
- Skills install steps added to Phase 1 gate (superpowers, GSD, karpathy, context-mode, warden, trail-of-bits)

**Still to do before running:**
- npm install + .env files + Supabase project
