import { supabase } from '../lib/supabase/client';

export class CallService {
  static async getCalls(clinicId: string) {
    const { data, error } = await supabase
      .from('calls')
      .select('*')
      .eq('clinic_id', clinicId);
    
    if (error) throw error;
    return data;
  }

  static async getCallDetails(callId: string) {
    throw new Error('Not implemented');
  }
}
