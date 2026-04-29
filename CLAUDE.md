# CreativeOps

AI project planning tool for creative agencies. Users paste a client brief; the app returns a scoped project plan with phases, tasks, questions, and risks. Plans are saved, editable, collaborative, and exportable.

## Current milestone
**Phase 1 — Foundation** (in progress)
- [x] Install dependencies (`npm install` from root)
- [x] Create `.env.local` at monorepo root with real credentials
- [x] Create Supabase project, run migration SQL (9 tables confirmed)
- [x] Both servers start and respond (`/api/v1/health` → OK)
- [ ] Create demo service account, update `supabase/seed.sql` with UUID, run seed
- [ ] Verify Phase 1 gate: sign up → onboard → dashboard loads

## Tech stack
| Layer | Tech |
|---|---|
| Frontend | React 18 + Vite + TypeScript + Tailwind CSS |
| Routing | React Router v6 |
| Server state | TanStack Query v5 |
| Backend | Node.js + Express + TypeScript |
| Database + Auth | Supabase (Postgres + Supabase Auth) |
| AI | Anthropic SDK — `claude-sonnet-4-6` |
| Drag & drop | @dnd-kit |
| PDF export | @react-pdf/renderer (client-side, lazy loaded) |
| Frontend deploy | Vercel |
| Backend deploy | Railway |

## Commands
```bash
# From repo root
npm install           # install all workspaces

# Client (port 5173)
cd client && npm run dev

# Server (port 3001)
cd server && npm run dev

# Build all
npm run build
```

## Project structure
```
packages/shared/src/types.ts   — ALL TypeScript interfaces (single source of truth)
client/src/api/client.ts       — fetch wrapper, attaches Supabase JWT to every request
server/src/config/env.ts       — Zod-validated env vars (exits process on failure)
server/src/middleware/auth.ts  — verifyJWT middleware
server/src/services/anthropic.ts  — Anthropic SDK call + prompt
server/src/services/planParser.ts — JSON.parse + Zod validation + retry
server/src/services/planPersist.ts — atomic 5-table insert
supabase/migrations/001_initial_schema.sql — full schema + RLS
supabase/seed.sql              — demo project seed
```

## Code standards
1. All shared types live in `packages/shared/src/types.ts` — never redefine them
2. Server uses Supabase Admin (service-role) client for all DB operations — never forward user JWT to DB
3. `verifyJWT` middleware is the auth boundary — routes that pass it may trust `req.userId` and `req.profile`
4. Client PDF generation only — never route PDF through the server
5. Optimistic updates via TanStack Query `onMutate` for all kanban drag operations

## Gotchas
- Supabase Admin client bypasses RLS — all access control logic must be in middleware, not in DB queries
- `@react-pdf/renderer` is heavy (~300KB). Always lazy-load with `React.lazy`
- The `user_org_id()` SQL function is `SECURITY DEFINER` — it runs as the DB owner, not the calling user
- Route routers (tasks, questions, risks) use FULL paths (e.g. `'/tasks/:id'` not `'/:id'`) and are mounted at `/api/v1`. Do NOT use short paths — they'll match wildcard and conflict with other routers
- For navigation buttons use `<LinkButton to="...">` not `<Button as={Link}>` — Button always renders as `<button>`. LinkButton is in `components/ui/LinkButton.tsx`
- SSE token is in URL query param (Phase 2 known issue) — replace with fetch+ReadableStream before production
- **`@creativeops/shared` must be built before server compiles**: run `cd packages/shared && npm run build` first. The `dist/` folder must exist.
- **Env loading**: `server/src/loadEnv.ts` MUST be the first import in `index.ts`. TypeScript hoists all static imports — env validation in `config/env.ts` runs at import time, so dotenv must be called in a separate module that's listed first.
- **System env override**: Local dev uses `{ override: true }` in dotenv calls — prevents stale system-level env vars (e.g. empty `ANTHROPIC_API_KEY`) from shadowing `.env.local` values.
- **Express `AuthRequest` type**: Uses `Express` namespace augmentation in `server/src/types/index.ts`. Route handlers should type `req` as `Request` (from express), NOT `AuthRequest`. `AuthRequest` is kept as an alias only.

## Context rules
- **Bug fix**: Read the failing file, the relevant service, and the Supabase schema before changing anything
- **New feature**: Check `packages/shared/src/types.ts` first, add types if needed, then implement server route → client hook → UI component
- **Refactor**: Don't touch working code without a specific reason. One file at a time.
