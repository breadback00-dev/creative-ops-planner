-- ─────────────────────────────────────────────────────────────────────────────
-- CreativeOps — Demo Seed Data
-- Creates a realistic demo project visible to all (is_demo = true)
-- Owned by the demo service account (id must match a real auth.users row).
-- Run AFTER the migration.
-- ─────────────────────────────────────────────────────────────────────────────

-- NOTE: Replace 'DEMO_USER_ID' with the actual UUID of the demo@creativeops.io
-- service account after creating it in Supabase Auth.

DO $$
DECLARE
  demo_user_id UUID := 'd2507bec-ae9c-4ac7-9c20-d23ad7fd2658';
  proj_id      UUID;
  plan_id      UUID;
  phase1_id    UUID;
  phase2_id    UUID;
  phase3_id    UUID;
BEGIN
  -- Ensure profile exists
  INSERT INTO profiles (id, full_name, job_title, onboarded)
  VALUES (demo_user_id, 'CreativeOps Demo', 'System', true)
  ON CONFLICT (id) DO NOTHING;

  -- Demo project
  INSERT INTO projects (id, owner_id, title, brief_text, deadline, budget, team_size, deliverable_type, status, is_demo, brief_quality_score)
  VALUES (
    gen_random_uuid(),
    demo_user_id,
    'Meridian — Brand Refresh',
    'Meridian is a mid-size architecture and interior design studio based in Bristol. They are undergoing a strategic rebrand to position themselves as a premium, sustainability-led practice ahead of their 10th anniversary. The new brand should feel considered, contemporary, and confident — moving away from their current corporate aesthetic. Deliverables include a new logo and visual identity system, brand guidelines, stationery, website redesign, and social media templates. The client has a strong internal marketing team who will handle ongoing content production. Budget is £42,000. Team of 7. Launch required by end of Q3.',
    '2026-09-30',
    42000,
    7,
    'brand_identity',
    'active',
    true,
    82
  )
  RETURNING id INTO proj_id;

  -- Plan
  INSERT INTO plans (id, project_id, version, is_current, summary, generated_by)
  VALUES (
    gen_random_uuid(),
    proj_id,
    1,
    true,
    'A phased brand refresh for Meridian covering discovery, identity design, and rollout across digital and print. Strong brief with clear budget and timeline. Key risks centre on stakeholder alignment and scope creep on the website.',
    demo_user_id
  )
  RETURNING id INTO plan_id;

  -- Phase 1
  INSERT INTO phases (id, plan_id, project_id, name, description, order_index, duration_days)
  VALUES (gen_random_uuid(), plan_id, proj_id, 'Discovery & Strategy', 'Stakeholder interviews, competitor audit, brand positioning workshop, and brief alignment.', 0, 14)
  RETURNING id INTO phase1_id;

  INSERT INTO tasks (phase_id, project_id, title, role, estimated_hours, status, order_index) VALUES
  (phase1_id, proj_id, 'Stakeholder interviews (3 sessions)', 'Account Manager', 6, 'done', 0),
  (phase1_id, proj_id, 'Competitor brand audit', 'Strategist', 8, 'done', 1),
  (phase1_id, proj_id, 'Brand positioning workshop', 'Creative Director', 4, 'in_progress', 2),
  (phase1_id, proj_id, 'Write creative brief and present back', 'Creative Director', 4, 'todo', 3);

  -- Phase 2
  INSERT INTO phases (id, plan_id, project_id, name, description, order_index, duration_days)
  VALUES (gen_random_uuid(), plan_id, proj_id, 'Identity Design', 'Logo development, colour system, typography, and initial brand expression.', 1, 21)
  RETURNING id INTO phase2_id;

  INSERT INTO tasks (phase_id, project_id, title, role, estimated_hours, status, order_index) VALUES
  (phase2_id, proj_id, 'Logo concepts (3 directions)', 'Senior Designer', 24, 'todo', 0),
  (phase2_id, proj_id, 'Colour palette development', 'Designer', 8, 'todo', 1),
  (phase2_id, proj_id, 'Typography selection and pairing', 'Designer', 4, 'todo', 2),
  (phase2_id, proj_id, 'Client presentation — round 1', 'Creative Director', 3, 'todo', 3),
  (phase2_id, proj_id, 'Refinements and round 2 presentation', 'Senior Designer', 12, 'todo', 4),
  (phase2_id, proj_id, 'Brand guidelines document', 'Designer', 16, 'todo', 5);

  -- Phase 3
  INSERT INTO phases (id, plan_id, project_id, name, description, order_index, duration_days)
  VALUES (gen_random_uuid(), plan_id, proj_id, 'Rollout & Delivery', 'Apply identity to website, stationery, and social templates. Handover and training.', 2, 28)
  RETURNING id INTO phase3_id;

  INSERT INTO tasks (phase_id, project_id, title, role, estimated_hours, status, order_index) VALUES
  (phase3_id, proj_id, 'Website wireframes and UX', 'UX Designer', 20, 'todo', 0),
  (phase3_id, proj_id, 'Website visual design (8 key templates)', 'Senior Designer', 32, 'todo', 1),
  (phase3_id, proj_id, 'Stationery suite (business cards, letterhead, email sig)', 'Designer', 10, 'todo', 2),
  (phase3_id, proj_id, 'Social media templates (12 formats)', 'Designer', 14, 'todo', 3),
  (phase3_id, proj_id, 'Brand asset handover and client training', 'Account Manager', 4, 'todo', 4);

  -- Questions
  INSERT INTO questions (project_id, question_text, is_answered, order_index) VALUES
  (proj_id, 'Does the website redesign include a full CMS build or design-only handover to a dev team?', false, 0),
  (proj_id, 'Are there any existing brand equity elements (icon, colour, tagline) that must be retained?', false, 1),
  (proj_id, 'Who is the primary decision maker for sign-off — the founding partner or the marketing lead?', true, 2),
  (proj_id, 'Is there a specific photography style or will a photoshoot be required as part of this scope?', false, 3),
  (proj_id, 'What print specifications are needed for stationery — digital letterpress, standard offset, or other?', false, 4);

  UPDATE questions SET answer_text = 'Primary sign-off is with the founding partner, Maria Ochoa. Marketing lead reviews first.', answered_by = demo_user_id WHERE project_id = proj_id AND order_index = 2;

  -- Risks
  INSERT INTO risks (project_id, title, description, severity, mitigation, status, order_index) VALUES
  (proj_id, 'Scope creep on website', 'Client may request a full CMS build once they see wireframes, which is outside the current brief.', 'high', 'Confirm website scope in writing before Phase 3 begins. Include a change order process in the contract.', 'open', 0),
  (proj_id, 'Stakeholder misalignment', 'Two founding partners have reportedly different visions for the rebrand direction.', 'medium', 'Ensure both partners attend the positioning workshop. Get written sign-off on creative brief before any design work begins.', 'open', 1),
  (proj_id, 'Timeline pressure', 'Q3 deadline (end of September) is tight given a 7-person team with other live projects.', 'medium', 'Lock Phase 1 completion by end of April. Build 5-day buffer into each phase.', 'mitigated', 2),
  (proj_id, 'Brand guidelines scope', 'A comprehensive guidelines document can balloon in scope. Current estimate may be insufficient.', 'low', 'Agree document sections upfront: usage rules, colour, type, logo, photography, examples only.', 'open', 3);

END $$;
