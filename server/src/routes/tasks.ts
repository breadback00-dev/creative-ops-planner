import { Router } from 'express';
import type { Response } from 'express';
import { z } from 'zod';
import { verifyJWT } from '../middleware/auth';
import { supabaseAdmin } from '../config/supabase';
import { assertProjectAccess } from '../lib/projectAccess';
import type { AuthRequest } from '../types';

const router = Router();

// ── Zod schemas ───────────────────────────────────────────────────────────────

const reorderSchema = z.array(z.object({
  id:          z.string().uuid('Each task id must be a valid UUID'),
  status:      z.enum(['todo', 'in_progress', 'done']),
  order_index: z.number().int().min(0),
})).min(1, 'At least one update is required');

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

// GET /api/v1/projects/:id/tasks
router.get('/projects/:id/tasks', verifyJWT as never, async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { phase } = req.query;

  if (!await checkAccess(id, req, res)) return;

  let query = supabaseAdmin
    .from('tasks')
    .select('*')
    .eq('project_id', id)
    .order('order_index');

  if (phase) {
    query = query.eq('phase_id', phase);
  }

  const { data, error } = await query;
  if (error) {
    res.status(500).json({ message: 'Failed to fetch tasks' });
    return;
  }

  res.json(data);
});

// POST /api/v1/projects/:id/tasks
router.post('/projects/:id/tasks', verifyJWT as never, async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { phase_id, title, description, role, estimated_hours } = req.body as {
    phase_id: string;
    title: string;
    description?: string;
    role?: string;
    estimated_hours?: number;
  };

  if (!phase_id || !title?.trim()) {
    res.status(400).json({ message: 'phase_id and title are required' });
    return;
  }

  if (!await checkAccess(id, req, res)) return;

  // Get max order_index for this phase
  const { data: maxRow } = await supabaseAdmin
    .from('tasks')
    .select('order_index')
    .eq('phase_id', phase_id)
    .order('order_index', { ascending: false })
    .limit(1)
    .single();

  const { data, error } = await supabaseAdmin
    .from('tasks')
    .insert({
      project_id:      id,
      phase_id,
      title:           title.trim(),
      description:     description ?? null,
      role:            role ?? null,
      estimated_hours: estimated_hours ?? null,
      status:          'todo',
      order_index:     (maxRow?.order_index ?? -1) + 1,
    })
    .select()
    .single();

  if (error) {
    res.status(500).json({ message: 'Failed to create task' });
    return;
  }

  res.status(201).json(data);
});

// PUT /api/v1/tasks/:id
router.put('/tasks/:id', verifyJWT as never, async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { title, description, status, role, estimated_hours, assignee_id, due_date } = req.body as {
    title?: string;
    description?: string;
    status?: string;
    role?: string;
    estimated_hours?: number;
    assignee_id?: string | null;
    due_date?: string | null;
  };

  // Resolve ownership via task → project
  const { data: taskRow } = await supabaseAdmin
    .from('tasks').select('project_id').eq('id', id).maybeSingle();
  if (!taskRow) {
    res.status(404).json({ message: 'Task not found' });
    return;
  }
  if (!await checkAccess(taskRow.project_id, req, res)) return;

  const updates: Record<string, unknown> = {};
  if (title !== undefined)           updates.title           = title;
  if (description !== undefined)     updates.description     = description;
  if (status !== undefined)          updates.status          = status;
  if (role !== undefined)            updates.role            = role;
  if (estimated_hours !== undefined) updates.estimated_hours = estimated_hours;
  if (assignee_id !== undefined)     updates.assignee_id     = assignee_id;
  if (due_date !== undefined)        updates.due_date        = due_date;

  const { data, error } = await supabaseAdmin
    .from('tasks')
    .update(updates)
    .eq('id', id)
    .select()
    .single();

  if (error || !data) {
    res.status(404).json({ message: 'Task not found' });
    return;
  }

  res.json(data);
});

// DELETE /api/v1/tasks/:id
router.delete('/tasks/:id', verifyJWT as never, async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  const { data: taskRow } = await supabaseAdmin
    .from('tasks').select('project_id').eq('id', id).maybeSingle();
  if (!taskRow) {
    res.status(404).json({ message: 'Task not found' });
    return;
  }
  if (!await checkAccess(taskRow.project_id, req, res)) return;

  const { error } = await supabaseAdmin.from('tasks').delete().eq('id', id);
  if (error) {
    res.status(500).json({ message: 'Failed to delete task' });
    return;
  }

  res.status(204).send();
});

// PATCH /api/v1/tasks/reorder
router.patch('/tasks/reorder', verifyJWT as never, async (_req: AuthRequest, res: Response) => {
  const req = _req;

  // Validate payload shape + enum values
  const parse = reorderSchema.safeParse(req.body);
  if (!parse.success) {
    res.status(400).json({
      message: 'Invalid reorder payload',
      errors: parse.error.flatten(),
    });
    return;
  }
  const updates = parse.data;

  // Fetch all task IDs to get their project_ids — reject mixed-project payloads
  const taskIds = updates.map((u) => u.id);
  const { data: taskRows, error: taskFetchError } = await supabaseAdmin
    .from('tasks')
    .select('id, project_id')
    .in('id', taskIds);

  if (taskFetchError || !taskRows || taskRows.length !== taskIds.length) {
    res.status(404).json({ message: 'One or more tasks not found' });
    return;
  }

  const projectIds = [...new Set(taskRows.map((t) => t.project_id))];
  if (projectIds.length > 1) {
    // Reject payloads that span multiple projects — should never happen from the UI
    res.status(400).json({ message: 'All tasks must belong to the same project' });
    return;
  }

  if (!await checkAccess(projectIds[0], req, res)) return;

  try {
    await Promise.all(
      updates.map((u) =>
        supabaseAdmin
          .from('tasks')
          .update({ status: u.status, order_index: u.order_index })
          .eq('id', u.id),
      ),
    );
    res.status(204).send();
  } catch (err) {
    console.error('[reorder] Error:', err);
    res.status(500).json({ message: 'Failed to reorder tasks' });
  }
});

export default router;
