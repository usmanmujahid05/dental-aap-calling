# Clinic Knowledge Base & AI Context Engine

This document outlines the setup and architecture for the Clinic Knowledge Base and AI Context Engine in the DentalFlow AI project.

## Overview
The Knowledge Base system allows clinics to manage their own information (hours, services, FAQs, etc.). The AI Context Engine dynamically retrieves this information to inject relevant context into the OpenAI Realtime API prompt when handling calls, ensuring accurate and isolated responses for each clinic.

## Components

### 1. Database (Supabase)
- **`knowledge_base` table**: Stores individual pieces of knowledge (FAQs, policies, etc.) with `clinic_id`, `title`, `content`, `category`, and `is_active` fields.
- **`clinics` table**: Stores core clinic profile data including `name`, `timezone`, and `business_hours`.

### 2. API Endpoints (`src/api/v1`)
Backend support for managing the knowledge base and clinic settings:
- `GET /api/v1/knowledge-base`: Fetch all active knowledge for the authenticated user's clinic.
- `POST /api/v1/knowledge-base`: Add a new knowledge base entry.
- `PUT /api/v1/knowledge-base/:id`: Update an existing entry.
- `DELETE /api/v1/knowledge-base/:id`: Delete an entry.
- `GET /api/v1/settings/clinic`: Fetch clinic profile.
- `PUT /api/v1/settings/clinic`: Update clinic profile (e.g., business hours).

All endpoints use `requireAuth` to enforce tenant isolation (RLS).

### 3. AI Context Engine (`voice-gateway/src/prompt-builder.ts`)
- Dynamically loads the specific clinic's profile (`clinics` table) and active knowledge base entries (`knowledge_base` table).
- Compiles the system instructions, function guidelines, clinic profile, and retrieved knowledge into a modular prompt string.
- Injects the prompt into the OpenAI Realtime API configuration.

### 4. Security
- Row Level Security (RLS) is enforced across the backend tables to isolate each clinic's data.
- The `voice-gateway` fetches context exclusively based on the `clinicId` securely extracted from the authenticated Twilio Webhook JWT token.

## Testing Locally
1. Start the main API server: `npm run dev`
2. Authenticate and create some Knowledge Base entries via the `POST /api/v1/knowledge-base` endpoint.
3. Start the Voice Gateway: `npm run dev` in the `voice-gateway` directory.
4. Call your configured Twilio phone number. The Voice Gateway will securely look up the clinic ID from the JWT token and load the corresponding Knowledge Base data into the system prompt.
5. Ask the AI questions regarding the FAQ or policies you set up; it should answer accurately based on the loaded context.