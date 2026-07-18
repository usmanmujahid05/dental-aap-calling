import { supabaseAdmin } from '../lib/supabase/admin';

export class PatientService {
  static async getPatients(clinicId: string) {
    const { data, error } = await supabaseAdmin
      .from('patients')
      .select('*')
      .eq('clinic_id', clinicId);
    
    if (error) throw error;
    return data;
  }

  static async lookupPatientByPhone(clinicId: string, phone: string) {
    const { data, error } = await supabaseAdmin
      .from('patients')
      .select('*')
      .eq('clinic_id', clinicId)
      .eq('phone', phone)
      .single();
    
    if (error) {
      if (error.code === 'PGRST116') return null; // Not found
      throw error;
    }
    return data;
  }

  static async createPatient(clinicId: string, data: any) {
    const { data: patient, error } = await supabaseAdmin
      .from('patients')
      .insert({ ...data, clinic_id: clinicId })
      .select('*')
      .single();
    if (error) throw error;
    return patient;
  }
}

