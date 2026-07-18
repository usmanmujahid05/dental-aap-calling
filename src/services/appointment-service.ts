import { supabaseAdmin } from '../lib/supabase/admin';

export class AppointmentService {
  static async getAppointments(clinicId: string) {
    const { data, error } = await supabaseAdmin
      .from('appointments')
      .select('*')
      .eq('clinic_id', clinicId);
    
    if (error) throw error;
    return data;
  }

  static async bookAppointment(clinicId: string, data: any) {
    const { data: appointment, error } = await supabaseAdmin
      .from('appointments')
      .insert({ ...data, clinic_id: clinicId })
      .select('*')
      .single();
    if (error) throw error;

    // Schedule notification
    if (data.patient_id) {
      const { data: patient } = await supabaseAdmin
        .from('patients')
        .select('phone, email')
        .eq('id', data.patient_id)
        .single();
        
      if (patient) {
        if (patient.phone) {
          await supabaseAdmin.from('notifications').insert({
            clinic_id: clinicId,
            patient_id: data.patient_id,
            appointment_id: appointment.id,
            type: 'sms',
            recipient: patient.phone,
            body: 'template:appointment_confirmation',
            scheduled_for: new Date().toISOString()
          });
        }
        if (patient.email) {
          await supabaseAdmin.from('notifications').insert({
            clinic_id: clinicId,
            patient_id: data.patient_id,
            appointment_id: appointment.id,
            type: 'email',
            recipient: patient.email,
            subject: 'Appointment Confirmation',
            body: 'template:appointment_confirmation',
            scheduled_for: new Date().toISOString()
          });
        }
      }
    }

    return appointment;
  }

  static async rescheduleAppointment(clinicId: string, id: string, newTime: Date) {
    const { data, error } = await supabaseAdmin
      .from('appointments')
      .update({ start_time: newTime.toISOString() })
      .eq('id', id)
      .eq('clinic_id', clinicId)
      .select('*')
      .single();
    if (error) throw error;
    return data;
  }

  static async cancelAppointment(clinicId: string, id: string) {
    const { data, error } = await supabaseAdmin
      .from('appointments')
      .update({ status: 'canceled' })
      .eq('id', id)
      .eq('clinic_id', clinicId)
      .select('*')
      .single();
    if (error) throw error;
    return data;
  }
}


