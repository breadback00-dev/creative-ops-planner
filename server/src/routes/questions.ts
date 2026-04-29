import { Router } from 'express';
import type { Response } from 'express';
import { verifyJWT } from '../middleware/auth';
import { supabaseAdmin } from '../config/supabase';
import { assertProjectAccess } from '../lib/projectAccess';
import type { AuthRequest } from '../types';

const router = Router();

// ── Helper ────────────────────────────────────────────────────────────────────

async function checkAccess(
  projectId: string,
  req: AuthRequest,
  res: Response,
): Promise<boolean> {
  try {
    await assertProjectAccess(projectId, req.userId, req.profile.org_id);
    return true;
  } catch (err) {
    const e = err as Error & { status?: number };
    res.status(e.status ?? 403).json({ message: e.message });
    return false;
  }
}

// ── Routes ────────────────────────────────────────────────────────────────────

// GET /api/v1/projects/:id/questions
router.get('/projects/:id/questions', verifyJWT as never, async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  if (!await checkAccess(id, req, res)) return;

  const { data, error } = await supabaseAdmin
    .from('questions')
    .select('*')
    .eq('project_id', id)
    .order('order_index');

  if (error) {
    res.status(500).json({ message: 'Failed to fetch questions' });
    return;
  }

  res.json(data);
});

// PUT /api/v1/questions/:id
router.put('/questions/:id', verifyJWT as never, async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  // Resolve ownership via question → project
  const { data: qRow } = await supabaseAdmin
    .from('questions').select('project_id').eq('id', id).maybeSingle();
  if (!qRow) {
    res.status(404).json({ message: 'Question not found' });
    return;
  }
  if (!await checkAccess(qRow.project_id, req, res)) return;

  const { is_answered, answer_text } = req.body as {
    is_answered: boolean;
    answer_text?: string;
  };

  const updates: Record<string, unknown> = { is_answered };
  if (answer_text !== undefined) updates.answer_text = answer_text;
  if (is_answered)               updates.answered_by = req.userId;

  const { data, error } = await supabaseAdmin
    .from('questions')
    .update(updates)
    .eq('id', id)
    .select()
    .single();

  if (error || !data) {
    res.status(404).json({ message: 'Question not found' });
    return;
  }

  res.json(data);
});

export default router;
