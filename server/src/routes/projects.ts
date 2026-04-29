import { Router } from 'express';
import type { Response } from 'express';
import { z } from 'zod';
import { rateLimit } from 'express-rate-limit';
import { verifyJWT } from '../middleware/auth';
import { supabaseAdmin } from '../config/supabase';
import { generatePlan } from '../services/anthropic';
import { persistPlan } from '../services/planPersist';
import { assertProjectAccess } from '../lib/projectAccess';
import { trackEvent } from '../lib/analytics';
import { logger } from '../lib/logger';
import type { AuthRequest } from '../types';

const router = Router();

// ── Zod schemas ───────────────────────────────────────────────────────────────

const createProjectSchema = z.object({
  title:            z.string().min(1, 'Title is required').max(200),
  brief_text:       z.string().min(10, 'Brief must be at least 10 characters'),
  deadline:         z.string().optional().nullable(),
  budget:           z.number().positive().optional().nullable(),
  team_size:        z.number().int().positive().optional().nullable(),
  deliverable_type: z.enum([
    'brand_identity', 'campaign', 'website', 'social_content',
    'video_production', 'event', 'pitch_deck', 'other',
  ]).optional().nullable(),
});

// ── Rate limiter for AI generation ───────────────────────────────────────────

const generateLimiter = rateLimit({
  windowMs: 30 * 1000,
  max:      process.env.NODE_ENV === 'development' ? 10 : 1,
  keyGenerator: (req) => `${(req as AuthRequest).userId}-${req.params.id}`,
  message: { message: 'Please wait 30 seconds before regenerating a plan' },
  standardHeaders: true,
  legacyHeaders:   false,
});

// ── Routes ────────────────────────────────────────────────────────────────────

// GET /api/v1/projects/demo — no auth
router.get('/demo', async (_req, res: Response) => {
  const { data, error } = await supabaseAdmin
    .from('projects')
    .select(`*, plans!inner(*, phases(*, tasks(*))), questions(*), risks(*)`)
    .eq('is_demo', true)
    .eq('plans.is_current', true)
    .limit(1)
    .single();

  if (error || !data) {
    res.status(404).json({ message: 'Demo project not found' });
    return;
  }

  res.json(data);
});

// GET /api/v1/projects
router.get('/', verifyJWT as never, async (req: AuthRequest, res: Response) => {
  const { status } = req.query;
  const { org_id } = req.profile;

  let query = supabaseAdmin
    .from('projects')
    .select('*')
    .order('created_at', { ascending: false });

  if (org_id) {
    query = query.or(`owner_id.eq.${req.userId},org_id.eq.${org_id}`);
  } else {
    query = query.eq('owner_id', req.userId);
  }

  if (status) {
    query = query.eq('status', status);
  }

  const { data, error } = await query;
  if (error) {
    res.status(500).json({ message: 'Failed to fetch projects' });
    return;
  }

  res.json(data);
});

// POST /api/v1/projects
router.post('/', verifyJWT as never, async (req: AuthRequest, res: Response) => {
  const parse = createProjectSchema.safeParse(req.body);
  if (!parse.success) {
    res.status(400).json({
      message: 'Invalid request body',
      errors: parse.error.flatten().fieldErrors,
    });
    return;
  }

  const { title, brief_text, deadline, budget, team_size, deliverable_type } = parse.data;

  const { data, error } = await supabaseAdmin
    .from('projects')
    .insert({
      owner_id:         req.userId,
      org_id:           req.profile.org_id,
      title:            title.trim(),
      brief_text,
      deadline:         deadline ?? null,
      budget:           budget ?? null,
      team_size:        team_size ?? null,
      deliverable_type: deliverable_type ?? null,
      status:           'draft',
      is_demo:          false,
    })
    .select()
    .single();

  if (error) {
    res.status(500).json({ message: 'Failed to create project' });
    return;
  }

  // Track creation event (fire-and-forget)
  trackEvent(req.userId, 'project_created', {
    project_id:       data.id,
    deliverable_type: data.deliverable_type,
  });

  res.status(201).json(data);
});

// GET /api/v1/projects/:id
router.get('/:id', verifyJWT as never, async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { org_id } = req.profile;

  // Two-query approach: fetch project first, then fetch current plan separately.
  // This avoids !inner join excluding projects that don't have a plan yet.
  const { data: project, error: projectError } = await supabaseAdmin
    .from('projects')
    .select('*, questions(*), risks(*)')
    .eq('id', id)
    .or(org_id
      ? `owner_id.eq.${req.userId},org_id.eq.${org_id}`
      : `owner_id.eq.${req.userId}`)
    .maybeSingle();

  if (projectError) {
    res.status(500).json({ message: 'Failed to fetch project' });
    return;
  }

  if (!project) {
    res.status(404).json({ message: 'Project not found' });
    return;
  }

  // Fetch current plan separately (may not exist for brand-new projects)
  const { data: currentPlan } = await supabaseAdmin
    .from('plans')
    .select('*, phases(*, tasks(*))')
    .eq('project_id', id)
    .eq('is_current', true)
    .maybeSingle();

  res.json({ ...project, current_plan: currentPlan ?? null });
});

// PUT /api/v1/projects/:id
router.put('/:id', verifyJWT as never, async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { title, status, brief_text, deadline, budget, team_size, deliverable_type } = req.body as {
    title?: string;
    status?: string;
    brief_text?: string;
    deadline?: string;
    budget?: number;
    team_size?: number;
    deliverable_type?: string;
  };

  const updates: Record<string, unknown> = {};
  if (title)            updates.title            = title.trim();
  if (status)           updates.status           = status;
  if (brief_text)       updates.brief_text       = brief_text;
  if (deadline !== undefined) updates.deadline   = deadline ?? null;
  if (budget !== undefined)   updates.budget     = budget ?? null;
  if (team_size !== undefined) updates.team_size = team_size ?? null;
  if (deliverable_type !== undefined) updates.deliverable_type = deliverable_type ?? null;

  const { data, error } = await supabaseAdmin
    .from('projects')
    .update(updates)
    .eq('id', id)
    .eq('owner_id', req.userId)
    .select()
    .single();

  if (error || !data) {
    res.status(404).json({ message: 'Project not found or permission denied' });
    return;
  }

  res.json(data);
});

// DELETE /api/v1/projects/:id — soft delete
router.delete('/:id', verifyJWT as never, async (req: AuthRequest, res: Response) => {
  const { id } = req.params;

  const { error } = await supabaseAdmin
    .from('projects')
    .update({ status: 'archived' })
    .eq('id', id)
    .eq('owner_id', req.userId);

  if (error) {
    res.status(404).json({ message: 'Project not found or permission denied' });
    return;
  }

  res.status(204).send();
});

// POST /api/v1/projects/:id/generate
router.post(
  '/:id/generate',
  verifyJWT as never,
  generateLimiter as never,
  async (req: AuthRequest, res: Response) => {
    const { id } = req.params;

    // Verify caller owns / org-shares this project before spending AI credits
    let project;
    try {
      project = await assertProjectAccess(id, req.userId, req.profile.org_id);
    } catch (err) {
      const e = err as Error & { status?: number };
      res.status(e.status ?? 404).json({ message: e.message });
      return;
    }

    try {
      const aiPlan = await generatePlan({
        brief_text:       project.brief_text,
        deadline:         project.deadline,
        budget:           project.budget,
        team_size:        project.team_size,
        deliverable_type: project.deliverable_type,
      });

      const fullPlan = await persistPlan(id, req.userId, aiPlan);

      const isFirstGeneration = project.status === 'draft';

      // Mark project as active after first successful generation
      if (isFirstGeneration) {
        await supabaseAdmin
          .from('projects')
          .update({ status: 'active' })
          .eq('id', id);
      }

      // Track analytics (fire-and-forget)
      trackEvent(req.userId, isFirstGeneration ? 'plan_generated' : 'plan_regenerated', {
        project_id:       id,
        deliverable_type: project.deliverable_type,
      });

      res.json(fullPlan);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Plan generation failed';
      logger.error({ err, projectId: id }, '[generate] Plan generation failed');
      res.status(502).json({ message });
    }
  },
);

export default router;
