import { supabaseAdmin } from '../config/supabase';
import type { Project } from '@creativeops/shared';

/**
 * Verifies the caller owns or org-shares the project.
 * Returns the project row on success.
 * Throws an Error with `.status = 403` if access is denied.
 * Throws an Error with `.status = 500` on a DB error.
 *
 * Use this at the top of any route handler that reads or writes
 * a project or any of its child resources (tasks, questions, risks).
 */
export async function assertProjectAccess(
  projectId: string,
  userId: string,
  orgId: string | null,
): Promise<Project> {
  const base = supabaseAdmin
    .from('projects')
    .select('*')
    .eq('id', projectId);

  const { data, error } = await (orgId
    ? base.or(`owner_id.eq.${userId},org_id.eq.${orgId}`)
    : base.eq('owner_id', userId)
  ).maybeSingle();

  if (error) {
    const e = new Error('Failed to verify project access') as Error & { status: number };
    e.status = 500;
    throw e;
  }
  if (!data) {
    const e = new Error('Project not found or access denied') as Error & { status: number };
    e.status = 403;
    throw e;
  }
  return data as Project;
}
