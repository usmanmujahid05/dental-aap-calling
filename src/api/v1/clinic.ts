import { Router, Request, Response } from 'express';
import { supabaseAdmin } from '../../lib/supabase/admin';
import { requireAuth } from '../../lib/auth/middleware';

const router = Router();
router.use(requireAuth);

router.get('/', async (req: Request, res: Response): Promise<void> => {
  const clinicId = (req as any).clinicId;
  const { data, error } = await supabaseAdmin
    .from('clinics')
    .select('*')
    .eq('id', clinicId)
    .single();

  if (error) {
    res.status(500).json({ error: error.message });
    return;
  }
  res.json({ data });
});

router.put('/', async (req: Request, res: Response): Promise<void> => {
  const clinicId = (req as any).clinicId;
  const userId = (req as any).user.id;
  const { name, timezone, business_hours, ai_config, notification_settings } = req.body;

  const { data, error } = await supabaseAdmin
    .from('clinics')
    .update({
      name,
      timezone,
      business_hours,
      ai_config,
      notification_settings
    })
    .eq('id', clinicId)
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
    resource_type: 'clinic',
    resource_id: clinicId,
    changes: { name, timezone, business_hours, ai_config, notification_settings }
  });

  res.json({ data });
});

export default router;