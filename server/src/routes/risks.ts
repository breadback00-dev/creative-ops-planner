import { Router } from 'express';
import type { Response } from 'express';
import { z } from 'zod';
import { verifyJWT } from '../middleware/auth';
import { supabaseAdmin } from '../config/supabase';
import { assertProjectAccess } from '../lib/projectAccess';
import type { AuthRequest } from '../types';

const router = Router();

// ── Zod schemas ───────────────────────────────────────────────────────────────

const createRiskSchema = z.object({
  title:       z.string().min(1, 'Title is required').max(200),
  description: z.string().optional(),
  severity:    z.enum(['low', 'medium', 'high', 'critical']),
  mitigation:  z.string().optional(),
});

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

// GET /api/v1/projects/:id/risks
router.get('/projects/:id/risks', verifyJWT as never, async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  if (!await checkAccess(id, req, res)) return;

  const { data, error } = await supabaseAdmin
    .from('risks')
    .select('*')
    .eq('project_id', id)
    .order('order_index');

  if (error) {
    res.status(500).json({ message: 'Failed to fetch risks' });
    return;
  }

  res.json(data);
});

// POST /api/v1/projects/:id/risks
router.post('/projects/:id/risks', verifyJWT as never, async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  const parse = createRiskSchema.safeParse(req.body);
  if (!parse.success) {
    res.status(400).json({
      message: 'Invalid request body',
      errors: parse.error.flatten().fieldErrors,
    });
    return;
  }

  if (!await checkAccess(id, req, res)) return;

  const { title, description, severity, mitigation } = parse.data;

  const { data: maxRow } = await supabaseAdmin
    .from('risks')
    .select('order_index')
    .eq('project_id', id)
    .order('order_index', { ascending: false })
    .limit(1)
    .single();

  const { data, error } = await supabaseAdmin
    .from('risks')
    .insert({
      project_id:  id,
      title:       title.trim(),
      description: description ?? null,
      severity,
      mitigation:  mitigation ?? null,
      status:      'open',
      order_index: (maxRow?.order_index ?? -1) + 1,
    })
    .select()
    .single();

  if (error) {
    res.status(500).json({ message: 'Failed to create risk' });
    return;
  }

  res.status(201).json(data);
});

// PUT /api/v1/risks/:id
router.put('/risks/:id', verifyJWT as never, async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  // Resolve ownership via risk → project
  const { data: riskRow } = await supabaseAdmin
    .from('risks').select('project_id').eq('id', id).maybeSingle();
  if (!riskRow) {
    res.status(404).json({ message: 'Risk not found' });
    return;
  }
  if (!await checkAccess(riskRow.project_id, req, res)) return;

  const { title, description, severity, mitigation, status, owner_id } = req.body as {
    title?: string;
    description?: string;
    severity?: string;
    mitigation?: string;
    status?: string;
    owner_id?: string | null;
  };

  const updates: Record<string, unknown> = {};
  if (title !== undefined)       updates.title       = title;
  if (description !== undefined) updates.description = description;
  if (severity !== undefined)    updates.severity    = severity;
  if (mitigation !== undefined)  updates.mitigation  = mitigation;
  if (status !== undefined)      updates.status      = status;
  if (owner_id !== undefined)    updates.owner_id    = owner_id;

  const { data, error } = await supabaseAdmin
    .from('risks')
    .update(updates)
    .eq('id', id)
    .select()
    .single();

  if (error || !data) {
    res.status(404).json({ message: 'Risk not found' });
    return;
  }

  res.json(data);
});

// DELETE /api/v1/risks/:id
router.delete('/risks/:id', verifyJWT as never, async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  const { data: riskRow } = await supabaseAdmin
    .from('risks').select('project_id').eq('id', id).maybeSingle();
  if (!riskRow) {
    res.status(404).json({ message: 'Risk not found' });
    return;
  }
  if (!await checkAccess(riskRow.project_id, req, res)) return;

  const { error } = await supabaseAdmin.from('risks').delete().eq('id', id);
  if (error) {
    res.status(500).json({ message: 'Failed to delete risk' });
    return;
  }

  res.status(204).send();
});

export default router;
