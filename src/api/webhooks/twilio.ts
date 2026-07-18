import { Router, Request, Response, NextFunction } from 'express';
import { supabaseAdmin } from '../../lib/supabase/admin';
import twilio from 'twilio';
import jwt from 'jsonwebtoken';

const router = Router();
const GATEWAY_SECRET = process.env.GATEWAY_SECRET || 'dev-secret';
const authToken = process.env.TWILIO_AUTH_TOKEN;

// Middleware to validate Twilio signature
export const validateTwilio = (req: Request, res: Response, next: NextFunction): void => {
  if (!authToken) {
    next();
    return;
  }
  const twilioSignature = req.headers['x-twilio-signature'];
  const url = `${process.env.APP_URL || `https://${req.headers.host}`}${req.originalUrl}`;
  
  const isValid = twilio.validateRequest(authToken, twilioSignature as string, url, req.body);
  if (!isValid) {
    res.status(403).send('Invalid Twilio Signature');
    return;
  }
  next();
};

router.use(validateTwilio);

router.post('/voice', async (req: Request, res: Response): Promise<void> => {
  const { CallSid, From, To } = req.body;

  try {
    // 1. Find clinic by Twilio phone number
    const { data: clinic, error: clinicError } = await supabaseAdmin
      .from('clinics')
      .select('id')
      .eq('twilio_phone_number', To)
      .single();

    if (clinicError || !clinic) {
      const response = new twilio.twiml.VoiceResponse();
      response.say('We are sorry, but this number is not currently in service.');
      res.type('text/xml').send(response.toString());
      return;
    }

    // 2. Create call record
    const { data: call, error: callError } = await supabaseAdmin
      .from('calls')
      .insert({
        clinic_id: clinic.id,
        twilio_call_sid: CallSid,
        direction: 'inbound',
        from_number: From,
        to_number: To,
        status: 'in_progress'
      })
      .select('id')
      .single();

    if (callError) {
      console.error('Error creating call record:', callError);
      const response = new twilio.twiml.VoiceResponse();
      response.say('An application error occurred while processing your call. Please try again later.');
      res.type('text/xml').send(response.toString());
      return;
    }

    // 3. Generate JWT for the Voice Gateway
    const token = jwt.sign(
      { clinic_id: clinic.id, call_id: call.id },
      GATEWAY_SECRET,
      { expiresIn: '1h' }
    );

    // 4. Return TwiML to connect to Voice Gateway
    const wssUrl = process.env.VOICE_GATEWAY_URL || `wss://${req.headers.host}/stream`;
    
    const response = new twilio.twiml.VoiceResponse();
    const connect = response.connect();
    connect.stream({
      url: `${wssUrl}?token=${token}`
    });

    res.type('text/xml').send(response.toString());
  } catch (err) {
    console.error('Error handling inbound call:', err);
    const response = new twilio.twiml.VoiceResponse();
    response.say('A system error has occurred.');
    res.type('text/xml').send(response.toString());
  }
});

router.post('/status', async (req: Request, res: Response): Promise<void> => {
  const { CallSid, CallStatus, CallDuration, RecordingUrl } = req.body;

  try {
    const updateData: any = {
      status: CallStatus,
    };
    if (CallDuration) updateData.duration_seconds = parseInt(CallDuration, 10);
    if (RecordingUrl) updateData.recording_url = RecordingUrl;
    if (CallStatus === 'completed' || CallStatus === 'failed' || CallStatus === 'busy' || CallStatus === 'no-answer' || CallStatus === 'canceled') {
      updateData.ended_at = new Date().toISOString();
    }

    await supabaseAdmin
      .from('calls')
      .update(updateData)
      .eq('twilio_call_sid', CallSid);

    res.json({ status: 'ok' });
  } catch (err) {
    console.error('Error updating call status:', err);
    res.status(500).json({ error: 'Failed to update status' });
  }
});

export default router;
