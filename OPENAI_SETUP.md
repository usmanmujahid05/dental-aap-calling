# OpenAI Realtime Voice Integration

This document outlines the steps to configure and test the OpenAI Realtime Voice Integration for DentalFlow AI.

## 1. Prerequisites

- An OpenAI account with API credits.
- An OpenAI API Key with access to the Realtime API (`gpt-4o-realtime-preview-2024-10-01`).
- The Twilio Voice Gateway already configured (see `TWILIO_SETUP.md`).
- A Supabase project set up.

## 2. Environment Variables

Add the following to your `.env` file in the main application (for future admin API usage) and to `.env` in the `voice-gateway` directory:

```env
OPENAI_API_KEY=your-openai-api-key
```

Make sure your `voice-gateway/.env` looks like this:

```env
PORT=8080
GATEWAY_SECRET="your-secure-jwt-secret"
OPENAI_API_KEY="your-openai-api-key"
SUPABASE_URL="https://your-project.supabase.co"
SUPABASE_SERVICE_ROLE_KEY="your-service-role-key"
```

## 3. Architecture Overview

1. **Inbound Call:** User calls the Twilio number. Twilio requests the `/api/webhooks/twilio/voice` endpoint in the main app.
2. **WebSocket Connect:** Twilio opens a WebSocket connection to the Voice Gateway.
3. **OpenAI Connect:** The Voice Gateway creates a corresponding WebSocket connection to `wss://api.openai.com/v1/realtime`.
4. **Bi-directional Streaming:**
   - Audio from the caller is received by the Gateway via Twilio `media` events (G.711 u-law).
   - The Gateway forwards this audio verbatim to OpenAI via `input_audio_buffer.append` events.
   - OpenAI's `gpt-4o-realtime-preview` model listens, transcribes, and responds.
   - Audio from OpenAI (`response.audio.delta` events) is sent back to Twilio via `media` events.
5. **Interruptions:** If the user speaks while OpenAI is talking, OpenAI detects this via Server VAD and sends an `input_audio_buffer.speech_started` event. The Gateway sends a `clear` event to Twilio to stop playing the current AI response.
6. **Logging:** When the call ends, the transcript and token usage are stored in the `ai_conversations` table in Supabase.

## 4. Local Testing

1. Start your local development database if needed.
2. Start the main app:
   ```bash
   npm run dev
   ```
3. Start the Voice Gateway:
   ```bash
   cd voice-gateway
   npm run dev
   ```
4. Call your configured Twilio phone number.
5. The Voice Gateway logs will show:
   - `New WebSocket connection attempt`
   - `Connection authorized for clinic ...`
   - `Connected to OpenAI Realtime API`
   - `Stream started`
6. Speak into your phone. The AI will respond.
7. Hang up. The logs will show `Conversation metadata saved for call ...`. Check the `ai_conversations` table in Supabase to see the recorded transcript and metadata.
