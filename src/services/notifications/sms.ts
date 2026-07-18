import twilio from 'twilio';

export async function sendSms(to: string, body: string) {
  console.log(`[SMS] Sending to ${to}: ${body}`);
  
  if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
    try {
      const client = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
      const message = await client.messages.create({ 
        body, 
        to, 
        from: process.env.TWILIO_PHONE_NUMBER 
      });
      return { providerId: message.sid };
    } catch (e: any) {
      console.error('[SMS] Twilio Error:', e);
      throw e;
    }
  }

  // Fallback for dev without Twilio creds
  return { providerId: `mock_sms_${Date.now()}` };
}

