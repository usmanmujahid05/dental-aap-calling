import { supabaseAdmin } from '../supabase-client';

export class ClinicService {
  static async getClinicHours(clinicId: string) {
    const { data, error } = await supabaseAdmin
      .from('clinics')
      .select('business_hours, timezone')
      .eq('id', clinicId)
      .single();
    
    if (error) throw new Error('Clinic not found');
    
    // Default fallback if not set
    return data.business_hours || {
      monday: '9:00 AM - 5:00 PM',
      tuesday: '9:00 AM - 5:00 PM',
      wednesday: '9:00 AM - 5:00 PM',
      thursday: '9:00 AM - 5:00 PM',
      friday: '9:00 AM - 3:00 PM',
      saturday: 'Closed',
      sunday: 'Closed',
      timezone: data.timezone
    };
  }

  static async getClinicServices(clinicId: string) {
    return [
      { name: 'General Checkup', durationMinutes: 30 },
      { name: 'Teeth Cleaning', durationMinutes: 30 },
      { name: 'Cavity Filling', durationMinutes: 60 },
      { name: 'Tooth Extraction', durationMinutes: 60 },
      { name: 'Root Canal', durationMinutes: 90 },
      { name: 'Emergency Consultation', durationMinutes: 15 }
    ];
  }

  static async getClinicLocation(clinicId: string) {
    return "123 Dental Way, Suite 100, Smile City, CA 90210";
  }
}
