# Notification & Communication Engine

This document details the architecture and features of the DentalFlow AI Notification & Communication Engine.

## Overview
The Notification Engine automatically communicates with patients using SMS and Email, ensuring high attendance rates and a seamless patient experience. The system runs a Node.js-based scheduler polling for pending notifications, while database triggers queue events automatically to minimize manual intervention and ensure accurate communication tracking.

## Components

### 1. Database Layer (`supabase/migrations/00000000000001_notifications.sql`)
- **`notifications` table**: Tracks all individual messages (SMS/Email) with delivery status, recipient, body, type, provider_id, and retry_count.
- **`notification_templates` table**: Enables clinics to create customized copy for their messages, utilizing dynamic placeholders.
- **Triggers**:
  - `appointment_notifications_trigger`: Automatically queues confirmation SMS/Email, 24-hour, and 2-hour reminders upon appointment creation. It also queues reschedule and cancellation notices.
  - `call_notifications_trigger`: Detects missed calls (status='completed', outcome='missed') and queues a follow-up SMS.
  - `cleanup_stale_notifications_trigger`: Cancels pending reminders if an appointment is rescheduled or cancelled to prevent duplicate/incorrect notifications.

### 2. Services (`src/services/notifications/`)
- **`scheduler.ts`**: The core background job runner. It periodically (every 60s) queries the `notifications` table for records where `status = 'pending'` and `scheduled_for <= now()`.
  - Replaces placeholders (`{{patient_name}}`, `{{clinic_name}}`, `{{appointment_date}}`, `{{appointment_time}}`) using template data.
  - Calls the appropriate provider service.
  - Marks status as `delivered` or increments `retry_count` (marking as `failed` if > 3).
- **`sms.ts`**: Twilio provider implementation (mocked by default in dev).
- **`email.ts`**: SendGrid/Nodemailer provider implementation (mocked by default in dev).

### 3. API Endpoints (`src/api/v1/notifications/`)
- `GET /api/v1/notifications/history`: View all historical and pending notifications.
- `POST /api/v1/notifications/:id/retry`: Manually re-queue a failed notification.
- `POST /api/v1/notifications/broadcast`: Send emergency or manual broadcasts to specific patients or the entire clinic.
- `GET/POST/PUT /api/v1/notifications/templates`: CRUD operations for clinic-specific message templates.

### 4. Settings (`src/api/v1/clinic.ts`)
- Updates to `PUT /api/v1/settings/clinic` now accept `notification_settings` (e.g. `{"reminders_enabled": true}`).

## Security & Isolation
- Row Level Security (RLS) policies prevent cross-tenant access to `notifications` and `notification_templates`.
- Stale background jobs are proactively cancelled via DB triggers to avoid duplicate alerting.
