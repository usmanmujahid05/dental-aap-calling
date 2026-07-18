import { supabaseAdmin } from '../supabase-client';

export class AppointmentService {
  static async getAppointmentsByPatientPhone(clinicId: string, phone: string) {
    // Join patients table to get the appointment
    const { data: patient } = await supabaseAdmin
      .from('patients')
      .select('id')
      .eq('clinic_id', clinicId)
      .eq('phone', phone)
      .single();

    if (!patient) return [];

    const { data, error } = await supabaseAdmin
      .from('appointments')
      .select('*')
      .eq('clinic_id', clinicId)
      .eq('patient_id', patient.id)
      .gte('starts_at', new Date().toISOString())
      .order('starts_at', { ascending: true });

    if (error) throw new Error(`Failed to lookup appointments: ${error.message}`);
    return data;
  }

  static async checkAvailability(clinicId: string, startsAt: Date, endsAt: Date) {
    // Check if there are any overlapping appointments
    const { data, error } = await supabaseAdmin
      .from('appointments')
      .select('id')
      .eq('clinic_id', clinicId)
      .neq('status', 'cancelled')
      .neq('status', 'no_show')
      .lt('starts_at', endsAt.toISOString())
      .gt('ends_at', startsAt.toISOString());

    if (error) throw new Error(`Failed to check availability: ${error.message}`);

    return data && data.length === 0;
  }

  static async bookAppointment(
    clinicId: string, 
    patientId: string, 
    callId: string, 
    serviceType: string, 
    startsAt: Date, 
    durationMinutes: number
  ) {
    const endsAt = new Date(startsAt.getTime() + durationMinutes * 60000);

    // Business rules: no past appointments
    if (startsAt < new Date()) {
      throw new Error('Cannot book an appointment in the past.');
    }

    // Check availability
    const isAvailable = await this.checkAvailability(clinicId, startsAt, endsAt);
    if (!isAvailable) {
      throw new Error('The requested time slot is already booked.');
    }

    const { data, error } = await supabaseAdmin
      .from('appointments')
      .insert({
        clinic_id: clinicId,
        patient_id: patientId,
        call_id: callId,
        service_type: serviceType,
        starts_at: startsAt.toISOString(),
        ends_at: endsAt.toISOString(),
        status: 'scheduled',
        created_by: 'ai'
      })
      .select()
      .single();

    if (error) throw new Error(`Failed to book appointment: ${error.message}`);
    return data;
  }

  static async rescheduleAppointment(clinicId: string, appointmentId: string, newStartsAt: Date, durationMinutes: number) {
    if (newStartsAt < new Date()) throw new Error('Cannot reschedule to the past.');

    // Check existing appointment
    const { data: existing, error: getError } = await supabaseAdmin
      .from('appointments')
      .select('id, status')
      .eq('id', appointmentId)
      .eq('clinic_id', clinicId)
      .single();

    if (getError || !existing) throw new Error('Appointment not found.');
    if (existing.status === 'cancelled') throw new Error('Cannot reschedule a cancelled appointment.');

    const newEndsAt = new Date(newStartsAt.getTime() + durationMinutes * 60000);

    // Temp exclude current appointment from availability check...
    // Actually, simple query to check availability
    const { data: overlapping, error: overlapError } = await supabaseAdmin
      .from('appointments')
      .select('id')
      .eq('clinic_id', clinicId)
      .neq('id', appointmentId) // exclude self
      .neq('status', 'cancelled')
      .neq('status', 'no_show')
      .lt('starts_at', newEndsAt.toISOString())
      .gt('ends_at', newStartsAt.toISOString());

    if (overlapError) throw new Error('Availability check failed.');
    if (overlapping && overlapping.length > 0) throw new Error('The new time slot is unavailable.');

    const { data, error } = await supabaseAdmin
      .from('appointments')
      .update({
        starts_at: newStartsAt.toISOString(),
        ends_at: newEndsAt.toISOString(),
        status: 'rescheduled',
        updated_at: new Date().toISOString()
      })
      .eq('id', appointmentId)
      .select()
      .single();

    if (error) throw new Error(`Failed to reschedule: ${error.message}`);
    return data;
  }

  static async cancelAppointment(clinicId: string, appointmentId: string) {
    const { data, error } = await supabaseAdmin
      .from('appointments')
      .update({
        status: 'cancelled',
        updated_at: new Date().toISOString()
      })
      .eq('id', appointmentId)
      .eq('clinic_id', clinicId)
      .select()
      .single();

    if (error) throw new Error(`Failed to cancel: ${error.message}`);
    return data;
  }
}
