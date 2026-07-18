import { WebSocketServer, WebSocket } from 'ws';
import jwt from 'jsonwebtoken';
import http from 'http';
import { URL } from 'url';
import dotenv from 'dotenv';
import { OpenAIRealtimeClient } from './openai-realtime';
import { TwilioStreamHandler } from './twilio-stream';
import { FunctionExecutor } from './function-executor';
import { supabaseAdmin } from './supabase-client';
import { PromptBuilder } from './prompt-builder';

dotenv.config();

const PORT = process.env.PORT || 8080;
const GATEWAY_SECRET = process.env.GATEWAY_SECRET || 'dev-secret';
const OPENAI_API_KEY = process.env.OPENAI_API_KEY || 'placeholder';

const server = http.createServer((req, res) => {
  if (req.url === '/health') {
    res.writeHead(200);
    res.end('OK');
    return;
  }
  res.writeHead(404);
  res.end();
});

const wss = new WebSocketServer({ server });

wss.on('connection', async (ws: WebSocket, req: http.IncomingMessage) => {
  console.log('New WebSocket connection attempt');

  const requestUrl = new URL(req.url || '', `http://${req.headers.host}`);
  const token = requestUrl.searchParams.get('token');

  if (!token) {
    console.error('No token provided, closing connection');
    ws.close(1008, 'Token required');
    return;
  }

  let clinicId: string;
  let callId: string;

  try {
    const payload = jwt.verify(token, GATEWAY_SECRET) as { clinic_id: string; call_id: string };
    clinicId = payload.clinic_id;
    callId = payload.call_id;
    console.log(`Connection authorized for clinic ${clinicId}, call ${callId}`);
  } catch (err) {
    console.error('Invalid token', err);
    ws.close(1008, 'Invalid token');
    return;
  }

  let streamSid: string | null = null;

  const systemPrompt = await PromptBuilder.buildPrompt(clinicId);

  const openAiClient = new OpenAIRealtimeClient({
    apiKey: OPENAI_API_KEY,
    systemPrompt: systemPrompt,
    onAudioDelta: (base64Audio) => {
      if (streamSid && ws.readyState === WebSocket.OPEN) {
        ws.send(TwilioStreamHandler.generateAudioPayload(streamSid, base64Audio));
      }
    },
    onSpeechStarted: () => {
      if (streamSid && ws.readyState === WebSocket.OPEN) {
        ws.send(TwilioStreamHandler.generateClearEvent(streamSid));
      }
    },
    onFunctionCall: async (name, args) => {
      return await FunctionExecutor.execute(name, args, { clinicId, callId });
    }
  });

  openAiClient.connect().catch((err) => {
    console.error('Failed to connect to OpenAI Realtime API:', err);
    ws.close(1011, 'Internal Server Error');
  });

  ws.on('message', (data: string) => {
    try {
      const message = JSON.parse(data);

      switch (message.event) {
        case 'connected':
          console.log('Twilio Media Stream connected');
          break;
        case 'start':
          streamSid = message.start.streamSid;
          console.log(`Stream started: ${streamSid}`);
          break;
        case 'media':
          if (message.media && message.media.payload) {
            openAiClient.sendAudio(message.media.payload);
          }
          break;
        case 'stop':
          console.log(`Stream stopped: ${streamSid}`);
          break;
        case 'mark':
          console.log(`Mark event received`);
          break;
        default:
          console.log('Unknown event:', message.event);
      }
    } catch (err) {
      console.error('Failed to parse message from Twilio', err);
    }
  });

  ws.on('close', async () => {
    console.log(`WebSocket connection closed for call ${callId}`);
    openAiClient.disconnect();

    try {
      // Store conversation metadata
      await supabaseAdmin.from('ai_conversations').upsert({
        call_id: callId,
        clinic_id: clinicId,
        model: 'gpt-4o-realtime-preview-2024-10-01',
        transcript: openAiClient.getTranscript(),
        function_calls: openAiClient.getFunctionCalls(),
        tokens_used: openAiClient.getTotalTokens()
      }, { onConflict: 'call_id' });
      console.log(`Conversation metadata saved for call ${callId}`);
    } catch (err) {
      console.error(`Error saving conversation metadata for call ${callId}:`, err);
    }
  });

  ws.on('error', (err: any) => {
    console.error(`WebSocket error for call ${callId}:`, err);
  });
});

server.listen(PORT, () => {
  console.log(`Voice Gateway running on port ${PORT}`);
});
