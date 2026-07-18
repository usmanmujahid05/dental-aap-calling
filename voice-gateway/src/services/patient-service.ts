import { supabaseAdmin } from '../supabase-client';

export class PatientService {
  static async lookupPatient(clinicId: string, phone: string) {
    const { data, error } = await supabaseAdmin
      .from('patients')
      .select('*')
      .eq('clinic_id', clinicId)
      .eq('phone', phone)
      .single();
    
    if (error) {
      if (error.code === 'PGRST116') return null; // Not found
      throw new Error(`Failed to lookup patient: ${error.message}`);
    }
    return data;
  }

  static async createPatient(clinicId: string, fullName: string, phone: string) {
    const { data, error } = await supabaseAdmin
      .from('patients')
      .insert({
        clinic_id: clinicId,
        full_name: fullName,
        phone: phone
      })
      .select()
      .single();

    if (error) {
      throw new Error(`Failed to create patient: ${error.message}`);
    }
    return data;
  }
}
