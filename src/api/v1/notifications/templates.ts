import { Router, Request, Response } from 'express';
import { supabaseAdmin } from '../../../lib/supabase/admin';

const router = Router();

router.get('/', async (req: Request, res: Response): Promise<void> => {
  const clinicId = (req as any).clinicId;
  const { data, error } = await supabaseAdmin
    .from('notification_templates')
    .select('*')
    .eq('clinic_id', clinicId)
    .order('created_at', { ascending: false });

  if (error) {
    res.status(500).json({ error: error.message });
    return;
  }
  res.json({ data });
});

router.post('/', async (req: Request, res: Response): Promise<void> => {
  const clinicId = (req as any).clinicId;
  const { name, type, subject, body, is_active } = req.body;

  const { data, error } = await supabaseAdmin
    .from('notification_templates')
    .insert({
      clinic_id: clinicId,
      name,
      type,
      subject,
      body,
      is_active: is_active !== undefined ? is_active : true
    })
    .select()
    .single();

  if (error) {
    res.status(500).json({ error: error.message });
    return;
  }
  res.status(201).json({ data });
});

router.put('/:id', async (req: Request, res: Response): Promise<void> => {
  const clinicId = (req as any).clinicId;
  const { id } = req.params;
  const { name, type, subject, body, is_active } = req.body;

  const { data, error } = await supabaseAdmin
    .from('notification_templates')
    .update({
      name,
      type,
      subject,
      body,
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
  res.json({ data });
});

export default router;
