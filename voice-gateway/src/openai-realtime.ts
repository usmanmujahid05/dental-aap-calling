import { WebSocket } from 'ws';
import { tools } from './tools';

export interface OpenAIOptions {
  apiKey: string;
  systemPrompt?: string;
  onAudioDelta?: (base64Audio: string) => void;
  onSpeechStarted?: () => void;
  onFunctionCall?: (name: string, args: any) => Promise<any>;
}

export class OpenAIRealtimeClient {
  private ws: WebSocket | null = null;
  private options: OpenAIOptions;
  private connected = false;

  private transcript: any[] = [];
  private functionCalls: any[] = [];
  private totalTokens = 0;

  constructor(options: OpenAIOptions) {
    this.options = options;
  }

  getTranscript() {
    return this.transcript;
  }

  getFunctionCalls() {
    return this.functionCalls;
  }

  getTotalTokens() {
    return this.totalTokens;
  }

  connect() {
    return new Promise<void>((resolve, reject) => {
      const url = 'wss://api.openai.com/v1/realtime?model=gpt-4o-realtime-preview-2024-10-01';
      this.ws = new WebSocket(url, {
        headers: {
          'Authorization': `Bearer ${this.options.apiKey}`,
          'OpenAI-Beta': 'realtime=v1'
        }
      });

      this.ws.on('open', () => {
        this.connected = true;
        console.log('Connected to OpenAI Realtime API');
        
        // Initialize session
        this.sendEvent({
          type: 'session.update',
          session: {
            modalities: ['audio', 'text'],
            instructions: this.options.systemPrompt || 'You are a helpful, friendly assistant for a dental clinic.',
            voice: 'alloy',
            input_audio_format: 'g711_ulaw',
            output_audio_format: 'g711_ulaw',
            input_audio_transcription: {
              model: 'whisper-1'
            },
            turn_detection: {
              type: 'server_vad',
              threshold: 0.5,
              prefix_padding_ms: 300,
              silence_duration_ms: 200
            },
            tools: tools
          }
        });

        resolve();
      });

      this.ws.on('message', async (data: string) => {
        try {
          const event = JSON.parse(data);
          await this.handleServerEvent(event);
        } catch (err) {
          console.error('Error parsing OpenAI message:', err);
        }
      });

      this.ws.on('error', (err) => {
        console.error('OpenAI WebSocket error:', err);
        if (!this.connected) reject(err);
      });

      this.ws.on('close', () => {
        this.connected = false;
        console.log('OpenAI Realtime connection closed');
      });
    });
  }

  private async handleServerEvent(event: any) {
    switch (event.type) {
      case 'response.audio.delta':
        if (this.options.onAudioDelta && event.delta) {
          this.options.onAudioDelta(event.delta);
        }
        break;
      case 'response.audio_transcript.done':
        this.transcript.push({ role: 'assistant', text: event.transcript });
        break;
      case 'conversation.item.input_audio_transcription.completed':
        this.transcript.push({ role: 'user', text: event.transcript });
        break;
      case 'input_audio_buffer.speech_started':
        console.log('User started speaking (interrupt detected)');
        // Cancel the current AI response if it's speaking
        this.sendEvent({ type: 'response.cancel' });
        if (this.options.onSpeechStarted) {
          this.options.onSpeechStarted();
        }
        break;
      case 'response.function_call_arguments.done':
        console.log(`Function call requested: ${event.name}`);
        this.functionCalls.push({ name: event.name, arguments: event.arguments });
        if (this.options.onFunctionCall) {
          try {
            const args = JSON.parse(event.arguments);
            const result = await this.options.onFunctionCall(event.name, args);
            this.sendEvent({
              type: 'conversation.item.create',
              item: {
                type: 'function_call_output',
                call_id: event.call_id,
                output: JSON.stringify(result)
              }
            });
            this.sendEvent({ type: 'response.create' });
          } catch (err: any) {
            console.error('Function call error:', err);
            this.sendEvent({
              type: 'conversation.item.create',
              item: {
                type: 'function_call_output',
                call_id: event.call_id,
                output: JSON.stringify({ error: err.message })
              }
            });
            this.sendEvent({ type: 'response.create' });
          }
        }
        break;
      case 'response.done':
        if (event.response?.usage?.total_tokens) {
          this.totalTokens += event.response.usage.total_tokens;
        }
        break;
      case 'error':
        console.error('OpenAI Realtime error:', event.error);
        break;
      // Other events like response.done can be handled to log conversation
    }
  }

  sendAudio(base64Audio: string) {
    if (!this.connected) return;
    this.sendEvent({
      type: 'input_audio_buffer.append',
      audio: base64Audio
    });
  }

  disconnect() {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.connected = false;
  }

  private sendEvent(event: any) {
    if (this.ws && this.connected) {
      this.ws.send(JSON.stringify(event));
    }
  }
}
