import { WebSocketServer, WebSocket } from 'ws';
import { Server } from 'http';
import jwt from 'jsonwebtoken';
import { supabaseAdmin } from '../../lib/supabase/admin';
import { AvailabilityService } from '../../services/availability-service';
import { AppointmentService } from '../../services/appointment-service';
import { PatientService } from '../../services/patient-service';
import { KnowledgeBaseService } from '../../services/kb-service';

const GATEWAY_SECRET = process.env.GATEWAY_SECRET || 'dev-secret';

export function setupVoiceGateway(server: Server) {
  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (request, socket, head) => {
    if (request.url && request.url.startsWith('/stream')) {
      const url = new URL(request.url, `http://${request.headers.host}`);
      const token = url.searchParams.get('token');

      if (!token) {
        socket.destroy();
        return;
      }

      jwt.verify(token, GATEWAY_SECRET, (err, decoded: any) => {
        if (err) {
          socket.destroy();
          return;
        }

        wss.handleUpgrade(request, socket, head, (ws) => {
          wss.emit('connection', ws, request, decoded);
        });
      });
    }
  });

  wss.on('connection', async (ws: WebSocket, request, decoded: any) => {
    const { clinic_id, call_id } = decoded;
    
    let streamSid = '';

    // Fetch clinic config
    const { data: clinic } = await supabaseAdmin
      .from('clinics')
      .select('name, ai_config')
      .eq('id', clinic_id)
      .single();

    const greeting = clinic?.ai_config?.greeting || `Hello, this is ${clinic?.name || 'the clinic'}. How can I help you?`;

    // Connect to OpenAI Realtime API
    const openaiWs = new WebSocket('wss://api.openai.com/v1/realtime?model=gpt-4o-realtime-preview', {
      headers: {
        'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`,
        'OpenAI-Beta': 'realtime=v1',
      }
    });

    openaiWs.on('open', () => {
      // Initialize OpenAI session
      openaiWs.send(JSON.stringify({
        type: 'session.update',
        session: {
          instructions: `You are a helpful dental receptionist for ${clinic?.name || 'the clinic'}. You should greet the user with: "${greeting}". You can check availability and book appointments.`,
          voice: 'alloy',
          input_audio_format: 'g711_ulaw',
          output_audio_format: 'g711_ulaw',
          turn_detection: {
            type: 'server_vad'
          },
          tools: [
            {
              type: 'function',
              name: 'check_availability',
              description: 'Check available appointment slots for a specific date',
              parameters: {
                type: 'object',
                properties: {
                  date: { type: 'string', description: 'ISO Date string (YYYY-MM-DD)' }
                },
                required: ['date']
              }
            },
            {
              type: 'function',
              name: 'book_appointment',
              description: 'Book a new appointment for a patient',
              parameters: {
                type: 'object',
                properties: {
                  phone: { type: 'string', description: 'Patient phone number' },
                  name: { type: 'string', description: 'Patient name' },
                  start_time: { type: 'string', description: 'ISO Datetime for the appointment' }
                },
                required: ['phone', 'name', 'start_time']
              }
            },
            {
              type: 'function',
              name: 'search_knowledge_base',
              description: 'Search the clinic knowledge base to answer patient questions about services, policies, prices, and procedures.',
              parameters: {
                type: 'object',
                properties: {
                  query: { type: 'string', description: 'Search keywords' }
                },
                required: ['query']
              }
            }
          ]
        }
      }));

      // Trigger the AI greeting
      openaiWs.send(JSON.stringify({
        type: 'conversation.item.create',
        item: {
          type: 'message',
          role: 'user',
          content: [
            {
              type: 'input_text',
              text: 'Hello'
            }
          ]
        }
      }));
      openaiWs.send(JSON.stringify({ type: 'response.create' }));
    });

    openaiWs.on('message', async (data) => {
      try {
        const msg = JSON.parse(data.toString());

        if (msg.type === 'response.audio.delta' && msg.delta) {
          // Send audio back to Twilio
          if (streamSid) {
            ws.send(JSON.stringify({
              event: 'media',
              streamSid: streamSid,
              media: {
                payload: msg.delta
              }
            }));
          }
        } else if (msg.type === 'response.function_call_arguments.done') {
          const fnName = msg.name;
          const args = JSON.parse(msg.arguments);
          let result: any = { error: 'Unknown function' };

          if (fnName === 'check_availability') {
            try {
              const slots = await AvailabilityService.checkAvailability(clinic_id, new Date(args.date), 'general');
              result = { available_slots: slots };
            } catch (e: any) {
              result = { error: e.message };
            }
          } else if (fnName === 'book_appointment') {
            try {
              let patient = await PatientService.lookupPatientByPhone(clinic_id, args.phone);
              if (!patient) {
                patient = await PatientService.createPatient(clinic_id, {
                  full_name: args.name,
                  phone: args.phone
                });
              }
              const end_time = new Date(new Date(args.start_time).getTime() + 60 * 60 * 1000); // 1 hour
              
              const appointment = await AppointmentService.bookAppointment(clinic_id, {
                patient_id: patient.id,
                start_time: args.start_time,
                end_time: end_time.toISOString(),
                status: 'scheduled',
                type: 'general'
              });
              result = { success: true, appointment_id: appointment.id };
            } catch (e: any) {
              result = { error: e.message };
            }
          } else if (fnName === 'search_knowledge_base') {
            try {
              const matches = await KnowledgeBaseService.search(clinic_id, args.query);
              result = { results: matches };
            } catch (e: any) {
              result = { error: e.message };
            }
          }

          // Send function result back to OpenAI
          openaiWs.send(JSON.stringify({
            type: 'conversation.item.create',
            item: {
              type: 'function_call_output',
              call_id: msg.call_id,
              output: JSON.stringify(result)
            }
          }));
          openaiWs.send(JSON.stringify({ type: 'response.create' }));
        }
      } catch (err) {
        console.error('Error processing OpenAI message', err);
      }
    });

    ws.on('message', (data) => {
      try {
        const msg = JSON.parse(data.toString());
        if (msg.event === 'start') {
          streamSid = msg.start.streamSid;
        } else if (msg.event === 'media') {
          if (openaiWs.readyState === WebSocket.OPEN) {
            openaiWs.send(JSON.stringify({
              type: 'input_audio_buffer.append',
              audio: msg.media.payload
            }));
          }
        }
      } catch (err) {
        console.error('Error processing Twilio message', err);
      }
    });

    ws.on('close', () => {
      if (openaiWs.readyState === WebSocket.OPEN) {
        openaiWs.close();
      }
    });

    openaiWs.on('close', () => {
      ws.close();
    });
  });
}
