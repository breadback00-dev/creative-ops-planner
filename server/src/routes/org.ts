import { Router } from 'express';
import type { Response } from 'express';
import { verifyJWT } from '../middleware/auth';
import { supabaseAdmin } from '../config/supabase';
import type { AuthRequest } from '../types';
import { slugify } from '../utils/slugify';

const router = Router();

// GET /api/v1/org
router.get('/', verifyJWT as never, async (req: AuthRequest, res: Response) => {
  const { org_id } = req.profile;
  if (!org_id) {
    res.json(null);
    return;
  }

  const { data, error } = await supabaseAdmin
    .from('organizations')
    .select(`*, members:org_memberships(*, profile:profiles(*))`)
    .eq('id', org_id)
    .single();

  if (error || !data) {
    res.status(404).json({ message: 'Organization not found' });
    return;
  }

  res.json(data);
});

// POST /api/v1/org
router.post('/', verifyJWT as never, async (req: AuthRequest, res: Response) => {
  const { name } = req.body as { name?: string };
  if (!name?.trim()) {
    res.status(400).json({ message: 'name is required' });
    return;
  }

  const slug = slugify(name.trim());

  const { data: org, error: orgError } = await supabaseAdmin
    .from('organizations')
    .insert({ name: name.trim(), slug })
    .select()
    .single();

  if (orgError) {
    const msg = orgError.message.includes('unique')
      ? 'An organization with that name already exists'
      : 'Failed to create organization';
    res.status(400).json({ message: msg });
    return;
  }

  // Set caller as owner
  await supabaseAdmin.from('org_memberships').insert({
    org_id:     org.id,
    user_id:    req.userId,
    role:       'owner',
    accepted_at: new Date().toISOString(),
  });

  await supabaseAdmin
    .from('profiles')
    .update({ org_id: org.id, role: 'owner' })
    .eq('id', req.userId);

  res.status(201).json(org);
});

// PUT /api/v1/org
router.put('/', verifyJWT as never, async (req: AuthRequest, res: Response) => {
  const { org_id, role } = req.profile;
  if (!org_id) {
    res.status(404).json({ message: 'No organization found' });
    return;
  }
  if (role !== 'owner' && role !== 'admin') {
    res.status(403).json({ message: 'Insufficient permissions' });
    return;
  }

  const { name } = req.body as { name?: string };
  if (!name?.trim()) {
    res.status(400).json({ message: 'name is required' });
    return;
  }

  const { data, error } = await supabaseAdmin
    .from('organizations')
    .update({ name: name.trim(), slug: slugify(name.trim()) })
    .eq('id', org_id)
    .select()
    .single();

  if (error || !data) {
    res.status(500).json({ message: 'Failed to update organization' });
    return;
  }

  res.json(data);
});

// POST /api/v1/org/invite
router.post('/invite', verifyJWT as never, async (req: AuthRequest, res: Response) => {
  const { org_id, role } = req.profile;
  if (!org_id) {
    res.status(400).json({ message: 'You must belong to an organization to invite members' });
    return;
  }
  if (role !== 'owner' && role !== 'admin') {
    res.status(403).json({ message: 'Insufficient permissions' });
    return;
  }

  const { email, role: inviteRole = 'member' } = req.body as {
    email?: string;
    role?: string;
  };

  if (!email?.trim()) {
    res.status(400).json({ message: 'email is required' });
    return;
  }

  const { error } = await supabaseAdmin.auth.admin.inviteUserByEmail(email.trim(), {
    data: { org_id, invite_role: inviteRole },
  });

  if (error) {
    res.status(500).json({ message: `Failed to invite user: ${error.message}` });
    return;
  }

  res.status(204).send();
});

// PUT /api/v1/org/members/:userId
router.put('/members/:userId', verifyJWT as never, async (req: AuthRequest, res: Response) => {
  const { org_id, role } = req.profile;
  if (!org_id || (role !== 'owner' && role !== 'admin')) {
    res.status(403).json({ message: 'Insufficient permissions' });
    return;
  }

  const { userId } = req.params;
  const { role: newRole } = req.body as { role: string };

  const { error } = await supabaseAdmin
    .from('org_memberships')
    .update({ role: newRole })
    .eq('org_id', org_id)
    .eq('user_id', userId);

  if (error) {
    res.status(500).json({ message: 'Failed to update member role' });
    return;
  }

  await supabaseAdmin
    .from('profiles')
    .update({ role: newRole })
    .eq('id', userId);

  res.status(204).send();
});

// DELETE /api/v1/org/members/:userId
router.delete('/members/:userId', verifyJWT as never, async (req: AuthRequest, res: Response) => {
  const { org_id, role } = req.profile;
  if (!org_id || (role !== 'owner' && role !== 'admin')) {
    res.status(403).json({ message: 'Insufficient permissions' });
    return;
  }

  const { userId } = req.params;

  const { error } = await supabaseAdmin
    .from('org_memberships')
    .delete()
    .eq('org_id', org_id)
    .eq('user_id', userId);

  if (error) {
    res.status(500).json({ message: 'Failed to remove member' });
    return;
  }

  await supabaseAdmin
    .from('profiles')
    .update({ org_id: null, role: null })
    .eq('id', userId);

  res.status(204).send();
});

export default router;
