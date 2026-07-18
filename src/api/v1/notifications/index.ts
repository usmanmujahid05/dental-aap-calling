import { Router, Request, Response } from 'express';
import { supabaseAdmin } from '../../../lib/supabase/admin';
import { requireAuth } from '../../../lib/auth/middleware';
import templatesRouter from './templates';

const router = Router();
router.use(requireAuth);

router.use('/templates', templatesRouter);

router.get('/history', async (req: Request, res: Response): Promise<void> => {
  const clinicId = (req as any).clinicId;
  const { data, error } = await supabaseAdmin
    .from('notifications')
    .select('*, patients(full_name)')
    .eq('clinic_id', clinicId)
    .order('created_at', { ascending: false })
    .limit(100);

  if (error) {
    res.status(500).json({ error: error.message });
    return;
  }
  res.json({ data });
});

router.post('/:id/retry', async (req: Request, res: Response): Promise<void> => {
  const clinicId = (req as any).clinicId;
  const { id } = req.params;

  const { data, error } = await supabaseAdmin
    .from('notifications')
    .update({
      status: 'pending',
      retry_count: 0,
      scheduled_for: new Date().toISOString()
    })
    .eq('id', id)
    .eq('clinic_id', clinicId)
    .select()
    .single();

  if (error) {
    res.status(500).json({ error: error.message });
    return;
  }
  res.json({ data, success: true });
});

router.post('/broadcast', async (req: Request, res: Response): Promise<void> => {
  const clinicId = (req as any).clinicId;
  const { subject, body, type, patientIds } = req.body;

  if (!body) {
    res.status(400).json({ error: 'Body is required' });
    return;
  }

  // If patientIds is empty, we could broadcast to all, but for safety let's require patient IDs for now
  let patientsQuery = supabaseAdmin
    .from('patients')
    .select('id, phone, email')
    .eq('clinic_id', clinicId);

  if (patientIds && patientIds.length > 0) {
    patientsQuery = patientsQuery.in('id', patientIds);
  }

  const { data: patients, error: patientsError } = await patientsQuery;

  if (patientsError) {
    res.status(500).json({ error: patientsError.message });
    return;
  }

  const notificationsToInsert = patients.map(p => ({
    clinic_id: clinicId,
    patient_id: p.id,
    type: type || 'sms',
    recipient: type === 'email' ? p.email : p.phone,
    subject: subject,
    body: body,
    status: 'pending',
    scheduled_for: new Date().toISOString()
  })).filter(n => n.recipient);

  if (notificationsToInsert.length === 0) {
    res.status(400).json({ error: 'No valid recipients found' });
    return;
  }

  const { data, error } = await supabaseAdmin
    .from('notifications')
    .insert(notificationsToInsert);

  if (error) {
    res.status(500).json({ error: error.message });
    return;
  }

  res.status(201).json({ success: true, count: notificationsToInsert.length });
});

export default router;
