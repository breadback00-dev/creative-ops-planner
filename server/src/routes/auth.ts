import { Router } from 'express';
import type { Response } from 'express';
import { verifyJWT } from '../middleware/auth';
import { supabaseAdmin } from '../config/supabase';
import type { AuthRequest } from '../types';

const router = Router();

// GET /api/v1/auth/me
router.get('/me', verifyJWT as never, async (req: AuthRequest, res: Response) => {
  res.json(req.profile);
});

// POST /api/v1/auth/onboard
router.post('/onboard', verifyJWT as never, async (req: AuthRequest, res: Response) => {
  const { full_name, job_title } = req.body as { full_name?: string; job_title?: string };

  if (!full_name?.trim() || !job_title?.trim()) {
    res.status(400).json({ message: 'full_name and job_title are required' });
    return;
  }

  const { data, error } = await supabaseAdmin
    .from('profiles')
    .update({ full_name: full_name.trim(), job_title: job_title.trim(), onboarded: true })
    .eq('id', req.userId)
    .select()
    .single();

  if (error) {
    res.status(500).json({ message: 'Failed to save profile' });
    return;
  }

  res.json(data);
});

// PUT /api/v1/auth/me
router.put('/me', verifyJWT as never, async (req: AuthRequest, res: Response) => {
  const { full_name, job_title, avatar_url } = req.body as {
    full_name?: string;
    job_title?: string;
    avatar_url?: string;
  };

  const updates: Record<string, unknown> = {};
  if (full_name)   updates.full_name  = full_name.trim();
  if (job_title)   updates.job_title  = job_title.trim();
  if (avatar_url !== undefined) updates.avatar_url = avatar_url;

  const { data, error } = await supabaseAdmin
    .from('profiles')
    .update(updates)
    .eq('id', req.userId)
    .select()
    .single();

  if (error) {
    res.status(500).json({ message: 'Failed to update profile' });
    return;
  }

  res.json(data);
});

export default router;
