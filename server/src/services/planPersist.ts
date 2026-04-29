import { supabaseAdmin } from '../config/supabase';
import type { AiPlanResponse, FullPlan } from '@creativeops/shared';

/**
 * Persists a parsed AI plan atomically.
 *
 * Uses the `persist_plan` Postgres RPC (migration 002) which wraps all inserts
 * in a single DB transaction — any failure rolls back everything, leaving the
 * previous plan intact.
 *
 * After the RPC returns, this function fetches the full composed result so the
 * caller gets the same FullPlan shape regardless of persistence path.
 *
 * Migration 002 must be applied to the Supabase project before this runs:
 *   supabase/migrations/002_persist_plan_rpc.sql
 */
export async function persistPlan(
  projectId: string,
  generatedBy: string,
  aiPlan: AiPlanResponse,
): Promise<FullPlan> {
  // ── Call the transactional RPC ────────────────────────────────────────────
  const { data: rpcResult, error: rpcError } = await supabaseAdmin.rpc('persist_plan', {
    p_project_id:   projectId,
    p_generated_by: generatedBy,
    p_plan_json:    aiPlan as unknown as Record<string, unknown>,
  });

  if (rpcError) {
    throw new Error(`Plan persistence failed: ${rpcError.message}`);
  }

  const planId = (rpcResult as { plan_id: string }).plan_id;

  // ── Fetch the full composed result ────────────────────────────────────────
  const { data: plan, error: planFetchError } = await supabaseAdmin
    .from('plans')
    .select('*, phases(*, tasks(*))')
    .eq('id', planId)
    .single();

  if (planFetchError || !plan) {
    throw new Error(`Failed to fetch persisted plan: ${planFetchError?.message}`);
  }

  // Questions and risks are fetched separately (project-scoped, not plan-scoped)
  const { data: questions } = await supabaseAdmin
    .from('questions')
    .select('*')
    .eq('project_id', projectId)
    .order('order_index');

  const { data: risks } = await supabaseAdmin
    .from('risks')
    .select('*')
    .eq('project_id', projectId)
    .order('order_index');

  return {
    ...plan,
    questions: questions ?? [],
    risks:     risks ?? [],
  } as FullPlan;
}
