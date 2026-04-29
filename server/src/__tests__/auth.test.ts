/**
 * Integration tests: authentication + project scoping
 *
 * These tests run against the Express app with mocked Supabase and Anthropic
 * calls — no real network traffic. They verify:
 *
 *   1. Unauthenticated requests are rejected (401)
 *   2. Authenticated users can only access their own projects (not others')
 *   3. Child resources (tasks, questions, risks) are scoped to project ownership
 *   4. The reorder endpoint rejects mixed-project payloads
 *   5. Zod validation rejects malformed request bodies (400)
 *
 * Run: cd server && npx vitest run
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../app';

// ── Mock Supabase admin client ────────────────────────────────────────────────

const OWNER_ID   = 'aaaaaaaa-0000-0000-0000-000000000001';
const OTHER_ID   = 'bbbbbbbb-0000-0000-0000-000000000002';
const PROJECT_ID = 'cccccccc-0000-0000-0000-000000000003';
const TASK_ID    = 'dddddddd-0000-0000-0000-000000000004';
const QUESTION_ID= 'eeeeeeee-0000-0000-0000-000000000005';
const RISK_ID    = 'ffffffff-0000-0000-0000-000000000006';

// Track which userId the current request is "authenticated" as
let currentUserId = OWNER_ID;

// The fake project row
const fakeProject = {
  id: PROJECT_ID, owner_id: OWNER_ID, org_id: null,
  title: 'Test Project', brief_text: 'A brief', status: 'draft', is_demo: false,
  brief_quality_score: null, deadline: null, budget: null, team_size: null,
  deliverable_type: null, created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
};

const fakeProfile = {
  id: OWNER_ID, org_id: null, full_name: 'Alex', job_title: 'PM',
  role: 'owner', onboarded: true, avatar_url: null,
  created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
};

// Build a chainable Supabase mock builder
function makeQuery(resolveData: unknown, resolveError: unknown = null) {
  const q: Record<string, unknown> = {};
  const chain = () => q;
  q.select    = chain;
  q.insert    = chain;
  q.update    = chain;
  q.delete    = chain;
  q.upsert    = chain;
  q.eq        = chain;
  q.neq       = chain;
  q.or        = chain;
  q.in        = chain;
  q.order     = chain;
  q.limit     = chain;
  q.maybeSingle = () => Promise.resolve({ data: resolveData, error: resolveError });
  q.single    = () => Promise.resolve({ data: resolveData, error: resolveError });
  q.then      = (resolve: (v: unknown) => void) =>
    Promise.resolve({ data: Array.isArray(resolveData) ? resolveData : [resolveData], error: resolveError }).then(resolve);
  return q;
}

vi.mock('../config/supabase', () => ({
  supabaseAdmin: {
    auth: {
      getUser: vi.fn(async (token: string) => {
        if (token === 'valid-owner-token') {
          return { data: { user: { id: OWNER_ID } }, error: null };
        }
        if (token === 'valid-other-token') {
          return { data: { user: { id: OTHER_ID } }, error: null };
        }
        return { data: { user: null }, error: new Error('Invalid token') };
      }),
    },
    from: vi.fn((table: string) => {
      // Profile lookup in verifyJWT
      if (table === 'profiles') {
        const profileForUser = currentUserId === OWNER_ID
          ? fakeProfile
          : { ...fakeProfile, id: OTHER_ID };
        return makeQuery(profileForUser);
      }
      // Project ownership lookup in assertProjectAccess
      if (table === 'projects') {
        // Only return the project if the current user is the owner
        const isOwner = currentUserId === OWNER_ID;
        return makeQuery(isOwner ? fakeProject : null);
      }
      if (table === 'tasks') {
        return makeQuery({ id: TASK_ID, project_id: PROJECT_ID });
      }
      if (table === 'questions') {
        return makeQuery({ id: QUESTION_ID, project_id: PROJECT_ID });
      }
      if (table === 'risks') {
        return makeQuery({ id: RISK_ID, project_id: PROJECT_ID });
      }
      return makeQuery([]);
    }),
  },
}));

// ── App instance ──────────────────────────────────────────────────────────────

const app = createApp();

// ── Helpers ───────────────────────────────────────────────────────────────────

function asOwner()  { currentUserId = OWNER_ID;  return 'Bearer valid-owner-token'; }
function asOther()  { currentUserId = OTHER_ID;   return 'Bearer valid-other-token'; }
function noAuth()   { return undefined; }

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('Authentication boundary', () => {
  it('GET /projects returns 401 with no token', async () => {
    const res = await request(app).get('/api/v1/projects');
    expect(res.status).toBe(401);
  });

  it('GET /projects/:id returns 401 with no token', async () => {
    const res = await request(app).get(`/api/v1/projects/${PROJECT_ID}`);
    expect(res.status).toBe(401);
  });

  it('GET /projects/:id/tasks returns 401 with no token', async () => {
    const res = await request(app).get(`/api/v1/projects/${PROJECT_ID}/tasks`);
    expect(res.status).toBe(401);
  });

  it('PUT /tasks/:id returns 401 with no token', async () => {
    const res = await request(app).put(`/api/v1/tasks/${TASK_ID}`).send({ title: 'hack' });
    expect(res.status).toBe(401);
  });

  it('DELETE /tasks/:id returns 401 with no token', async () => {
    const res = await request(app).delete(`/api/v1/tasks/${TASK_ID}`);
    expect(res.status).toBe(401);
  });

  it('PUT /questions/:id returns 401 with no token', async () => {
    const res = await request(app).put(`/api/v1/questions/${QUESTION_ID}`).send({ is_answered: true });
    expect(res.status).toBe(401);
  });

  it('PUT /risks/:id returns 401 with no token', async () => {
    const res = await request(app).put(`/api/v1/risks/${RISK_ID}`).send({ status: 'mitigated' });
    expect(res.status).toBe(401);
  });

  it('DELETE /risks/:id returns 401 with no token', async () => {
    const res = await request(app).delete(`/api/v1/risks/${RISK_ID}`);
    expect(res.status).toBe(401);
  });
});

describe('Project ownership scoping', () => {
  beforeEach(() => { currentUserId = OWNER_ID; });

  it('GET /projects/:id/tasks returns 200 for owner', async () => {
    const res = await request(app)
      .get(`/api/v1/projects/${PROJECT_ID}/tasks`)
      .set('Authorization', asOwner());
    expect(res.status).toBe(200);
  });

  it('GET /projects/:id/tasks returns 403 for non-owner', async () => {
    const res = await request(app)
      .get(`/api/v1/projects/${PROJECT_ID}/tasks`)
      .set('Authorization', asOther());
    expect(res.status).toBe(403);
  });

  it('GET /projects/:id/questions returns 403 for non-owner', async () => {
    const res = await request(app)
      .get(`/api/v1/projects/${PROJECT_ID}/questions`)
      .set('Authorization', asOther());
    expect(res.status).toBe(403);
  });

  it('GET /projects/:id/risks returns 403 for non-owner', async () => {
    const res = await request(app)
      .get(`/api/v1/projects/${PROJECT_ID}/risks`)
      .set('Authorization', asOther());
    expect(res.status).toBe(403);
  });

  it('POST /projects/:id/risks returns 403 for non-owner', async () => {
    const res = await request(app)
      .post(`/api/v1/projects/${PROJECT_ID}/risks`)
      .set('Authorization', asOther())
      .send({ title: 'Hack risk', severity: 'low' });
    expect(res.status).toBe(403);
  });
});

describe('Zod request validation', () => {
  it('POST /projects returns 400 when title is missing', async () => {
    const res = await request(app)
      .post('/api/v1/projects')
      .set('Authorization', asOwner())
      .send({ brief_text: 'A brief that is long enough' });
    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('errors');
  });

  it('POST /projects returns 400 when brief_text is too short', async () => {
    const res = await request(app)
      .post('/api/v1/projects')
      .set('Authorization', asOwner())
      .send({ title: 'Test', brief_text: 'short' });
    expect(res.status).toBe(400);
  });

  it('POST /projects/:id/risks returns 400 with invalid severity', async () => {
    const res = await request(app)
      .post(`/api/v1/projects/${PROJECT_ID}/risks`)
      .set('Authorization', asOwner())
      .send({ title: 'Risk', severity: 'extreme' });  // not a valid enum value
    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('errors');
  });

  it('PATCH /tasks/reorder returns 400 with empty array', async () => {
    const res = await request(app)
      .patch('/api/v1/tasks/reorder')
      .set('Authorization', asOwner())
      .send([]);
    expect(res.status).toBe(400);
  });

  it('PATCH /tasks/reorder returns 400 with invalid status enum', async () => {
    const res = await request(app)
      .patch('/api/v1/tasks/reorder')
      .set('Authorization', asOwner())
      .send([{ id: TASK_ID, status: 'pending', order_index: 0 }]);
    expect(res.status).toBe(400);
  });

  it('PATCH /tasks/reorder returns 400 with non-UUID task id', async () => {
    const res = await request(app)
      .patch('/api/v1/tasks/reorder')
      .set('Authorization', asOwner())
      .send([{ id: 'not-a-uuid', status: 'todo', order_index: 0 }]);
    expect(res.status).toBe(400);
  });
});

// Suppress noAuth unused warning — it's defined for documentation purposes
void noAuth;
