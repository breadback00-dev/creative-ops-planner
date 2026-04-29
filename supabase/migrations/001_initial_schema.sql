-- ─────────────────────────────────────────────────────────────────────────────
-- CreativeOps — Initial Schema
-- Run this in the Supabase SQL editor (or via supabase db push)
-- ─────────────────────────────────────────────────────────────────────────────

-- ── Extensions ───────────────────────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ── Organizations ─────────────────────────────────────────────────────────────
CREATE TABLE organizations (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name       TEXT NOT NULL,
  slug       TEXT NOT NULL UNIQUE,
  plan       TEXT NOT NULL DEFAULT 'free',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ── Profiles (extends auth.users) ────────────────────────────────────────────
CREATE TABLE profiles (
  id         UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  org_id     UUID REFERENCES organizations(id) ON DELETE SET NULL,
  full_name  TEXT,
  job_title  TEXT,
  role       TEXT CHECK (role IN ('owner', 'admin', 'member', 'viewer')),
  onboarded  BOOLEAN NOT NULL DEFAULT false,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ── Org memberships ───────────────────────────────────────────────────────────
CREATE TABLE org_memberships (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id      UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id     UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  role        TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'admin', 'member', 'viewer')),
  invited_by  UUID REFERENCES profiles(id),
  accepted_at TIMESTAMPTZ,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(org_id, user_id)
);

-- ── Projects ──────────────────────────────────────────────────────────────────
CREATE TABLE projects (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  org_id              UUID REFERENCES organizations(id) ON DELETE CASCADE,
  owner_id            UUID NOT NULL REFERENCES profiles(id),
  title               TEXT NOT NULL,
  brief_text          TEXT NOT NULL,
  deadline            DATE,
  budget              NUMERIC(12, 2),
  team_size           INTEGER,
  deliverable_type    TEXT CHECK (deliverable_type IN (
                        'brand_identity', 'campaign', 'website', 'social_content',
                        'video_production', 'event', 'pitch_deck', 'other'
                      )),
  status              TEXT NOT NULL DEFAULT 'draft' CHECK (status IN (
                        'draft', 'active', 'review', 'complete', 'archived'
                      )),
  is_demo             BOOLEAN NOT NULL DEFAULT false,
  brief_quality_score INTEGER CHECK (brief_quality_score BETWEEN 1 AND 100),
  created_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ── Plans (versioned, immutable once created) ─────────────────────────────────
CREATE TABLE plans (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id       UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  version          INTEGER NOT NULL DEFAULT 1,
  is_current       BOOLEAN NOT NULL DEFAULT true,
  summary          TEXT,
  raw_ai_response  JSONB,
  generated_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  generated_by     UUID REFERENCES profiles(id)
);

-- ── Phases ────────────────────────────────────────────────────────────────────
CREATE TABLE phases (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id            UUID NOT NULL REFERENCES plans(id) ON DELETE CASCADE,
  project_id         UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  name               TEXT NOT NULL,
  description        TEXT,
  order_index        INTEGER NOT NULL,
  duration_days      INTEGER,
  start_offset_days  INTEGER,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ── Tasks ─────────────────────────────────────────────────────────────────────
CREATE TABLE tasks (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phase_id         UUID NOT NULL REFERENCES phases(id) ON DELETE CASCADE,
  project_id       UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  title            TEXT NOT NULL,
  description      TEXT,
  role             TEXT,
  estimated_hours  NUMERIC(5, 1),
  status           TEXT NOT NULL DEFAULT 'todo' CHECK (status IN ('todo', 'in_progress', 'done')),
  assignee_id      UUID REFERENCES profiles(id) ON DELETE SET NULL,
  order_index      INTEGER NOT NULL,
  due_date         DATE,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ── Questions ─────────────────────────────────────────────────────────────────
CREATE TABLE questions (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id    UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  question_text TEXT NOT NULL,
  answer_text   TEXT,
  answered_by   UUID REFERENCES profiles(id) ON DELETE SET NULL,
  is_answered   BOOLEAN NOT NULL DEFAULT false,
  order_index   INTEGER NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ── Risks ─────────────────────────────────────────────────────────────────────
CREATE TABLE risks (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id  UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  title       TEXT NOT NULL,
  description TEXT,
  severity    TEXT NOT NULL DEFAULT 'medium' CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  mitigation  TEXT,
  status      TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'mitigated', 'accepted', 'closed')),
  owner_id    UUID REFERENCES profiles(id) ON DELETE SET NULL,
  order_index INTEGER NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ── Indexes ───────────────────────────────────────────────────────────────────
CREATE INDEX idx_projects_owner_id   ON projects(owner_id);
CREATE INDEX idx_projects_org_id     ON projects(org_id);
CREATE INDEX idx_projects_status     ON projects(status);
CREATE INDEX idx_plans_project_id    ON plans(project_id);
CREATE INDEX idx_plans_is_current    ON plans(project_id, is_current);
CREATE INDEX idx_phases_plan_id      ON phases(plan_id);
CREATE INDEX idx_tasks_project_id    ON tasks(project_id);
CREATE INDEX idx_tasks_phase_id      ON tasks(phase_id);
CREATE INDEX idx_tasks_status        ON tasks(status);
CREATE INDEX idx_questions_project   ON questions(project_id);
CREATE INDEX idx_risks_project       ON risks(project_id);
CREATE INDEX idx_memberships_org     ON org_memberships(org_id);
CREATE INDEX idx_memberships_user    ON org_memberships(user_id);

-- ── Updated_at triggers ───────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_profiles_updated_at    BEFORE UPDATE ON profiles    FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_organizations_updated  BEFORE UPDATE ON organizations FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_projects_updated_at    BEFORE UPDATE ON projects    FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_phases_updated_at      BEFORE UPDATE ON phases      FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_tasks_updated_at       BEFORE UPDATE ON tasks       FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_questions_updated_at   BEFORE UPDATE ON questions   FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_risks_updated_at       BEFORE UPDATE ON risks       FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ── Auto-create profile on signup ─────────────────────────────────────────────
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id)
  VALUES (NEW.id)
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- ── RLS ───────────────────────────────────────────────────────────────────────
ALTER TABLE organizations  ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles       ENABLE ROW LEVEL SECURITY;
ALTER TABLE org_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects       ENABLE ROW LEVEL SECURITY;
ALTER TABLE plans          ENABLE ROW LEVEL SECURITY;
ALTER TABLE phases         ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks          ENABLE ROW LEVEL SECURITY;
ALTER TABLE questions      ENABLE ROW LEVEL SECURITY;
ALTER TABLE risks          ENABLE ROW LEVEL SECURITY;

-- Helper: returns the org_id of the current user (cached per statement)
CREATE OR REPLACE FUNCTION user_org_id()
RETURNS UUID AS $$
  SELECT org_id FROM profiles WHERE id = auth.uid()
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- ── Profiles RLS ──────────────────────────────────────────────────────────────
CREATE POLICY "profiles_select" ON profiles
  FOR SELECT USING (
    id = auth.uid()
    OR (org_id IS NOT NULL AND org_id = user_org_id())
  );

CREATE POLICY "profiles_insert" ON profiles
  FOR INSERT WITH CHECK (id = auth.uid());

CREATE POLICY "profiles_update" ON profiles
  FOR UPDATE USING (id = auth.uid());

-- ── Organizations RLS ─────────────────────────────────────────────────────────
CREATE POLICY "orgs_select" ON organizations
  FOR SELECT USING (id = user_org_id());

CREATE POLICY "orgs_insert" ON organizations
  FOR INSERT WITH CHECK (true); -- controlled at app layer (verifyJWT)

CREATE POLICY "orgs_update" ON organizations
  FOR UPDATE USING (id = user_org_id());

-- ── Org memberships RLS ───────────────────────────────────────────────────────
CREATE POLICY "memberships_select" ON org_memberships
  FOR SELECT USING (org_id = user_org_id() OR user_id = auth.uid());

CREATE POLICY "memberships_insert" ON org_memberships
  FOR INSERT WITH CHECK (true); -- controlled at app layer

CREATE POLICY "memberships_update" ON org_memberships
  FOR UPDATE USING (org_id = user_org_id());

CREATE POLICY "memberships_delete" ON org_memberships
  FOR DELETE USING (org_id = user_org_id());

-- ── Projects RLS ──────────────────────────────────────────────────────────────
CREATE POLICY "projects_select" ON projects
  FOR SELECT USING (
    is_demo = true                                              -- demo always visible
    OR owner_id = auth.uid()                                    -- own projects
    OR (org_id IS NOT NULL AND org_id = user_org_id())          -- org shared
  );

CREATE POLICY "projects_insert" ON projects
  FOR INSERT WITH CHECK (owner_id = auth.uid());

CREATE POLICY "projects_update" ON projects
  FOR UPDATE USING (
    owner_id = auth.uid()
    OR (org_id IS NOT NULL AND org_id = user_org_id())
  );

CREATE POLICY "projects_delete" ON projects
  FOR DELETE USING (owner_id = auth.uid());

-- ── Helper subquery for downstream tables ─────────────────────────────────────
-- Used by plans, phases, tasks, questions, risks
-- A row is accessible if the parent project is accessible

CREATE POLICY "plans_select" ON plans
  FOR SELECT USING (
    project_id IN (
      SELECT id FROM projects
      WHERE is_demo = true
         OR owner_id = auth.uid()
         OR (org_id IS NOT NULL AND org_id = user_org_id())
    )
  );

CREATE POLICY "plans_insert" ON plans
  FOR INSERT WITH CHECK (true); -- controlled at app layer

CREATE POLICY "plans_update" ON plans
  FOR UPDATE USING (
    project_id IN (SELECT id FROM projects WHERE owner_id = auth.uid() OR org_id = user_org_id())
  );

-- Macro to avoid repeating the project membership subquery
-- (Repeat for phases, tasks, questions, risks)

CREATE POLICY "phases_select" ON phases
  FOR SELECT USING (
    project_id IN (
      SELECT id FROM projects
      WHERE is_demo = true OR owner_id = auth.uid() OR org_id = user_org_id()
    )
  );
CREATE POLICY "phases_insert" ON phases FOR INSERT WITH CHECK (true);
CREATE POLICY "phases_update" ON phases
  FOR UPDATE USING (project_id IN (SELECT id FROM projects WHERE owner_id = auth.uid() OR org_id = user_org_id()));

CREATE POLICY "tasks_select" ON tasks
  FOR SELECT USING (
    project_id IN (
      SELECT id FROM projects
      WHERE is_demo = true OR owner_id = auth.uid() OR org_id = user_org_id()
    )
  );
CREATE POLICY "tasks_insert" ON tasks FOR INSERT WITH CHECK (true);
CREATE POLICY "tasks_update" ON tasks
  FOR UPDATE USING (project_id IN (SELECT id FROM projects WHERE owner_id = auth.uid() OR org_id = user_org_id()));
CREATE POLICY "tasks_delete" ON tasks
  FOR DELETE USING (project_id IN (SELECT id FROM projects WHERE owner_id = auth.uid() OR org_id = user_org_id()));

CREATE POLICY "questions_select" ON questions
  FOR SELECT USING (
    project_id IN (
      SELECT id FROM projects
      WHERE is_demo = true OR owner_id = auth.uid() OR org_id = user_org_id()
    )
  );
CREATE POLICY "questions_insert" ON questions FOR INSERT WITH CHECK (true);
CREATE POLICY "questions_update" ON questions
  FOR UPDATE USING (project_id IN (SELECT id FROM projects WHERE owner_id = auth.uid() OR org_id = user_org_id()));

CREATE POLICY "risks_select" ON risks
  FOR SELECT USING (
    project_id IN (
      SELECT id FROM projects
      WHERE is_demo = true OR owner_id = auth.uid() OR org_id = user_org_id()
    )
  );
CREATE POLICY "risks_insert" ON risks FOR INSERT WITH CHECK (true);
CREATE POLICY "risks_update" ON risks
  FOR UPDATE USING (project_id IN (SELECT id FROM projects WHERE owner_id = auth.uid() OR org_id = user_org_id()));
CREATE POLICY "risks_delete" ON risks
  FOR DELETE USING (project_id IN (SELECT id FROM projects WHERE owner_id = auth.uid() OR org_id = user_org_id()));
