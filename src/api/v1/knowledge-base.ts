import { Router, Request, Response } from 'express';
import { supabaseAdmin } from '../../lib/supabase/admin';
import { requireAuth } from '../../lib/auth/middleware';

const router = Router();
router.use(requireAuth);

router.get('/', async (req: Request, res: Response): Promise<void> => {
  const clinicId = (req as any).clinicId;
  const { data, error } = await supabaseAdmin
    .from('knowledge_base')
    .select('*')
    .eq('clinic_id', clinicId)
    .order('updated_at', { ascending: false });

  if (error) {
    res.status(500).json({ error: error.message });
    return;
  }
  res.json({ data });
});

router.post('/', async (req: Request, res: Response): Promise<void> => {
  const clinicId = (req as any).clinicId;
  const userId = (req as any).user.id;
  const { title, content, category, is_active } = req.body;

  if (!content) {
    res.status(400).json({ error: 'Content is required' });
    return;
  }

  const { data, error } = await supabaseAdmin
    .from('knowledge_base')
    .insert({
      clinic_id: clinicId,
      title,
      content,
      category,
      is_active: is_active !== undefined ? is_active : true
    })
    .select()
    .single();

  if (error) {
    res.status(500).json({ error: error.message });
    return;
  }

  await supabaseAdmin.from('audit_logs').insert({
    clinic_id: clinicId,
    actor_type: 'user',
    actor_id: userId,
    action: 'create',
    resource_type: 'knowledge_base',
    resource_id: data.id,
    changes: { title, content, category, is_active }
  });

  res.status(201).json({ data });
});

router.put('/:id', async (req: Request, res: Response): Promise<void> => {
  const clinicId = (req as any).clinicId;
  const userId = (req as any).user.id;
  const { id } = req.params;
  const { title, content, category, is_active } = req.body;

  const { data, error } = await supabaseAdmin
    .from('knowledge_base')
    .update({
      title,
      content,
      category,
      is_active,
      updated_at: new Date().toISOString()
    })
    .eq('id', id)
    .eq('clinic_id', clinicId)
    .select()
    .single();

  if (error) {
    res.status(500).json({ error: error.message });
    return;
  }

  await supabaseAdmin.from('audit_logs').insert({
    clinic_id: clinicId,
    actor_type: 'user',
    actor_id: userId,
    action: 'update',
    resource_type: 'knowledge_base',
    resource_id: data.id,
    changes: { title, content, category, is_active }
  });

  res.json({ data });
});

router.delete('/:id', async (req: Request, res: Response): Promise<void> => {
  const clinicId = (req as any).clinicId;
  const userId = (req as any).user.id;
  const { id } = req.params;

  const { error } = await supabaseAdmin
    .from('knowledge_base')
    .delete()
    .eq('id', id)
    .eq('clinic_id', clinicId);

  if (error) {
    res.status(500).json({ error: error.message });
    return;
  }

  await supabaseAdmin.from('audit_logs').insert({
    clinic_id: clinicId,
    actor_type: 'user',
    actor_id: userId,
    action: 'delete',
    resource_type: 'knowledge_base',
    resource_id: id,
    changes: null
  });

  res.json({ success: true });
});

export default router;