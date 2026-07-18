import { supabaseAdmin } from '../lib/supabase/admin';

export class AvailabilityService {
  static async checkAvailability(clinicId: string, date: Date, serviceType: string) {
    // Basic implementation: check existing appointments for the day
    // In a real system, you'd check staff availability, business hours, and existing bookings
    
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    const { data: existingAppointments, error } = await supabaseAdmin
      .from('appointments')
      .select('start_time, end_time')
      .eq('clinic_id', clinicId)
      .gte('start_time', startOfDay.toISOString())
      .lte('start_time', endOfDay.toISOString())
      .not('status', 'eq', 'canceled');
      
    if (error) throw error;

    // Generate 9AM-5PM slots (mocking business logic)
    const slots = [];
    for (let hour = 9; hour < 17; hour++) {
      const slotTime = new Date(startOfDay);
      slotTime.setHours(hour, 0, 0, 0);
      
      const isBooked = existingAppointments?.some(app => {
        const appStart = new Date(app.start_time);
        // Simple check: if there's an appointment starting at exactly this hour
        return appStart.getTime() === slotTime.getTime();
      });

      if (!isBooked) {
        slots.push(slotTime.toISOString());
      }
    }

    return slots;
  }
}

