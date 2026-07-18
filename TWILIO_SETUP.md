# Twilio Infrastructure Setup

This document outlines the steps to configure the Twilio infrastructure for DentalFlow AI.

## 1. Prerequisites

- A Twilio account.
- A purchased Twilio phone number for testing.
- Your application URL (e.g., `https://your-domain.com`).
- The Voice Gateway URL (e.g., `wss://gateway.your-domain.com`).

## 2. Environment Variables

Add the following to your `.env` file in the main application:

```env
TWILIO_ACCOUNT_SID=your_account_sid
TWILIO_AUTH_TOKEN=your_auth_token
VOICE_GATEWAY_URL=wss://your-gateway-url/stream
GATEWAY_SECRET=your_secure_secret_key_for_jwt
```

Add the following to your `.env` file in the `voice-gateway` directory:

```env
PORT=8080
GATEWAY_SECRET=your_secure_secret_key_for_jwt
```

## 3. Database Configuration

Ensure your test clinic in the database has the `twilio_phone_number` set to the Twilio number you purchased (must be in E.164 format, e.g., `+12345678901`).

```sql
UPDATE clinics 
SET twilio_phone_number = '+12345678901' 
WHERE name = 'Your Clinic Name';
```

## 4. Twilio Console Setup

1. Go to the **Active Numbers** section in the Twilio Console.
2. Click on the phone number you want to configure.
3. Scroll down to the **Voice & Fax** section.
4. Under "A CALL COMES IN", configure the webhook:
   - **URL**: `https://your-domain.com/api/webhooks/twilio/voice`
   - **HTTP method**: `POST`
5. Further down under "CALL STATUS CHANGES", configure the webhook:
   - **URL**: `https://your-domain.com/api/webhooks/twilio/status`
   - **HTTP method**: `POST`
6. Click **Save**.

## 5. Testing the Infrastructure

1. Start the main application (`npm run dev`).
2. Start the voice gateway (`cd voice-gateway && npm run dev`).
3. Dial the Twilio phone number from a real phone.
4. The main app should log the incoming webhook and create a call record in the database.
5. The Twilio stream will then connect to your voice gateway WebSocket server.
6. The voice gateway will log the `connected` and `start` events.
7. Upon hanging up, the main app should receive a `status` webhook and update the call record to `completed`.

## 6. Architecture Overview

1. **Incoming Call**: Twilio sends a POST request to `/api/webhooks/twilio/voice`.
2. **Lookup**: The app looks up the clinic by the `To` phone number.
3. **Record Creation**: A new call record is created in the database.
4. **Token Generation**: A JWT is generated containing the `clinic_id` and `call_id`.
5. **Connect**: The app responds with TwiML `<Connect><Stream url="...">` containing the JWT.
6. **Stream Start**: Twilio initiates a WebSocket connection to the Voice Gateway.
7. **Authentication**: The Voice Gateway verifies the JWT.
8. **Media Relay**: The Voice Gateway parses Twilio Media stream packets.
9. **Status Updates**: Twilio sends periodic or end-of-call POST requests to `/api/webhooks/twilio/status` to update the call record.
