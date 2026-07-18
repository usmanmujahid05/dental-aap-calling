import { supabaseAdmin } from '../supabase-client';

export class SmsService {
  static async sendSMS(clinicId: string, phone: string, message: string) {
    // In a real implementation, you would call the Twilio SDK here.
    // For now, we will log it to the database as a sent SMS.
    const { data, error } = await supabaseAdmin
      .from('sms_logs')
      .insert({
        clinic_id: clinicId,
        body: message,
        status: 'sent',
        direction: 'outbound'
      })
      .select()
      .single();

    if (error) {
      console.error('Error logging SMS:', error);
      throw new Error('Failed to send SMS message');
    }

    console.log(`[SMS to ${phone}]: ${message}`);
    return { success: true, message: 'SMS sent successfully.' };
  }
}
