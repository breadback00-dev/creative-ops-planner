-- ─────────────────────────────────────────────────────────────────────────────
-- Migration 002: persist_plan RPC
--
-- Wraps the entire plan persistence operation in a single DB transaction.
-- Called by server/src/services/planPersist.ts via supabaseAdmin.rpc('persist_plan', {...})
--
-- Previously the server did 10+ sequential awaits with no rollback path.
-- This function runs inside BEGIN/COMMIT; any failure rolls back everything.
-- ─────────────────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION persist_plan(
  p_project_id   uuid,
  p_generated_by uuid,
  p_plan_json    jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_version       int;
  v_plan_id       uuid;
  v_phase         jsonb;
  v_phase_id      uuid;
  v_task          jsonb;
  v_result        jsonb;
BEGIN
  -- ── 1. Determine next version ────────────────────────────────────────────
  SELECT COALESCE(MAX(version), 0) + 1
  INTO   v_version
  FROM   plans
  WHERE  project_id = p_project_id;

  -- ── 2. Insert new plan (is_current = true) ───────────────────────────────
  INSERT INTO plans (project_id, version, is_current, summary, raw_ai_response, generated_by)
  VALUES (
    p_project_id,
    v_version,
    true,
    p_plan_json->>'summary',
    p_plan_json,
    p_generated_by
  )
  RETURNING id INTO v_plan_id;

  -- ── 3. Insert phases and tasks ───────────────────────────────────────────
  FOR v_phase IN SELECT * FROM jsonb_array_elements(p_plan_json->'phases')
  LOOP
    INSERT INTO phases (plan_id, project_id, name, description, order_index, duration_days)
    VALUES (
      v_plan_id,
      p_project_id,
      v_phase->>'name',
      v_phase->>'description',
      (v_phase->>'order_index')::int,
      (v_phase->>'duration_days')::int
    )
    RETURNING id INTO v_phase_id;

    FOR v_task IN SELECT * FROM jsonb_array_elements(v_phase->'tasks')
    LOOP
      INSERT INTO tasks (
        phase_id, project_id, title, description, role,
        estimated_hours, order_index, status
      )
      VALUES (
        v_phase_id,
        p_project_id,
        v_task->>'title',
        v_task->>'description',
        v_task->>'role',
        (v_task->>'estimated_hours')::numeric,
        (v_task->>'order_index')::int,
        'todo'
      );
    END LOOP;
  END LOOP;

  -- ── 4. Update brief_quality_score ────────────────────────────────────────
  UPDATE projects
  SET    brief_quality_score = (p_plan_json->>'brief_quality_score')::int
  WHERE  id = p_project_id;

  -- ── 5. Replace questions (delete old, insert fresh) ─────────────────────
  DELETE FROM questions WHERE project_id = p_project_id;

  INSERT INTO questions (project_id, question_text, order_index, is_answered)
  SELECT
    p_project_id,
    q->>'question_text',
    (q->>'order_index')::int,
    false
  FROM jsonb_array_elements(p_plan_json->'questions') AS q;

  -- ── 6. Replace risks (delete old, insert fresh) ──────────────────────────
  DELETE FROM risks WHERE project_id = p_project_id;

  INSERT INTO risks (project_id, title, description, severity, mitigation, order_index, status)
  SELECT
    p_project_id,
    r->>'title',
    r->>'description',
    (r->>'severity')::risk_severity,
    r->>'mitigation',
    (r->>'order_index')::int,
    'open'
  FROM jsonb_array_elements(p_plan_json->'risks') AS r;

  -- ── 7. Retire previous current plan(s) LAST ─────────────────────────────
  UPDATE plans
  SET    is_current = false
  WHERE  project_id = p_project_id
    AND  is_current = true
    AND  id <> v_plan_id;

  -- ── 8. Return the new plan id so the server can fetch the full result ────
  SELECT jsonb_build_object('plan_id', v_plan_id) INTO v_result;
  RETURN v_result;
END;
$$;

-- Grant execute to the service role (used by supabaseAdmin client)
GRANT EXECUTE ON FUNCTION persist_plan(uuid, uuid, jsonb) TO service_role;
