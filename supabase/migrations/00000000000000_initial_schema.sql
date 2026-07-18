-- ============ TENANT ROOT ============
CREATE TABLE clinics (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name              text NOT NULL,
  slug              text UNIQUE,
  twilio_phone_number text UNIQUE,      -- lookup key on inbound calls
  timezone          text NOT NULL DEFAULT 'America/New_York',
  business_hours    jsonb,              -- {mon:[{open,close}],...}
  ai_config         jsonb,              -- voice, greeting, escalation number
  status            text CHECK (status IN ('active','suspended','trial')),
  created_at        timestamptz DEFAULT now()
);

-- ============ USERS (staff, linked to Supabase Auth) ============
CREATE TABLE users (
  id          uuid PRIMARY KEY, -- In real app: REFERENCES auth.users(id)
  clinic_id   uuid REFERENCES clinics(id) NOT NULL,
  role        text CHECK (role IN ('owner','receptionist','admin')),
  full_name   text,
  email       text,
  phone       text,
  created_at  timestamptz DEFAULT now()
);

-- ============ PATIENTS ============
CREATE TABLE patients (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id    uuid REFERENCES clinics(id) NOT NULL,
  full_name    text, 
  phone        text NOT NULL,
  email        text,
  date_of_birth date,
  notes        text,
  created_at   timestamptz DEFAULT now(),
  UNIQUE (clinic_id, phone)
);

-- ============ CALLS ============
CREATE TABLE calls (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id      uuid REFERENCES clinics(id) NOT NULL,
  patient_id     uuid REFERENCES patients(id),
  twilio_call_sid text UNIQUE NOT NULL,
  direction      text CHECK (direction IN ('inbound','outbound')),
  from_number    text,
  to_number      text,
  status         text,
  outcome        text,
  duration_seconds int,
  recording_url  text,
  started_at     timestamptz DEFAULT now(),
  ended_at       timestamptz
);

-- ============ AI CONVERSATIONS ============
CREATE TABLE ai_conversations (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  call_id        uuid REFERENCES calls(id) UNIQUE NOT NULL,
  clinic_id      uuid REFERENCES clinics(id) NOT NULL,
  transcript     jsonb,
  function_calls jsonb,
  model          text,
  prompt_version text,
  tokens_used    int,
  cost_usd       numeric(8,4),
  sentiment      text
);

-- ============ APPOINTMENTS ============
CREATE TABLE appointments (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id    uuid REFERENCES clinics(id) NOT NULL,
  patient_id   uuid REFERENCES patients(id) NOT NULL,
  call_id      uuid REFERENCES calls(id),
  service_type text,
  starts_at    timestamptz NOT NULL,
  ends_at      timestamptz NOT NULL,
  status       text CHECK (status IN ('scheduled','confirmed','rescheduled','cancelled','completed','no_show')),
  created_by   text CHECK (created_by IN ('ai','staff')),
  notes        text,
  created_at   timestamptz DEFAULT now(),
  updated_at   timestamptz DEFAULT now()
);
-- Note: EXCLUDE constraint for double-booking would go here

-- ============ KNOWLEDGE BASE (RAG) ============
-- CREATE EXTENSION IF NOT EXISTS vector;
CREATE TABLE knowledge_base (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id   uuid REFERENCES clinics(id) NOT NULL,
  title       text,
  content     text NOT NULL,
  category    text,
  -- embedding vector(1536),
  is_active   boolean DEFAULT true,
  updated_at  timestamptz DEFAULT now()
);

-- ============ SMS LOGS ============
CREATE TABLE sms_logs (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id     uuid REFERENCES clinics(id) NOT NULL,
  patient_id    uuid REFERENCES patients(id),
  call_id       uuid REFERENCES calls(id),
  appointment_id uuid REFERENCES appointments(id),
  twilio_sid    text,
  direction     text,
  body          text,
  status        text,
  sent_at       timestamptz DEFAULT now()
);

-- ============ BILLING ============
CREATE TABLE subscriptions (
  id                     uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id              uuid REFERENCES clinics(id) UNIQUE NOT NULL,
  stripe_customer_id     text UNIQUE,
  stripe_subscription_id text UNIQUE,
  plan                   text,
  status                 text,
  minutes_included       int,
  minutes_used           int DEFAULT 0,
  current_period_start   timestamptz,
  current_period_end     timestamptz
);

CREATE TABLE billing_events (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id       uuid REFERENCES clinics(id) NOT NULL,
  subscription_id uuid REFERENCES subscriptions(id),
  stripe_event_id text UNIQUE,
  type            text,
  amount_usd      numeric(10,2),
  payload         jsonb,
  created_at      timestamptz DEFAULT now()
);

-- ============ AUDIT ============
CREATE TABLE audit_logs (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id   uuid REFERENCES clinics(id),
  actor_type  text CHECK (actor_type IN ('user','ai','system','webhook')),
  actor_id    uuid,
  action      text,
  resource_type text,
  resource_id uuid,
  changes     jsonb,
  ip_address  inet, -- Using inet type locally
  created_at  timestamptz DEFAULT now()
);

-- ============ RLS EXAMPLES ============
ALTER TABLE clinics ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view their own clinic" ON clinics
  FOR SELECT USING (id = (auth.jwt() ->> 'clinic_id')::uuid);

ALTER TABLE patients ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view their clinic's patients" ON patients
  FOR ALL USING (clinic_id = (auth.jwt() ->> 'clinic_id')::uuid);

ALTER TABLE knowledge_base ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view and edit their clinic's knowledge base" ON knowledge_base
  FOR ALL USING (clinic_id = (auth.jwt() ->> 'clinic_id')::uuid);

ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view their clinic's audit logs" ON audit_logs
  FOR SELECT USING (clinic_id = (auth.jwt() ->> 'clinic_id')::uuid);

ALTER TABLE subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view their clinic's subscriptions" ON subscriptions
  FOR SELECT USING (clinic_id = (auth.jwt() ->> 'clinic_id')::uuid);

ALTER TABLE billing_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view their clinic's billing_events" ON billing_events
  FOR SELECT USING (clinic_id = (auth.jwt() ->> 'clinic_id')::uuid);

CREATE TABLE notification_templates (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id    uuid REFERENCES clinics(id) NOT NULL,
  name         text NOT NULL,
  type         text NOT NULL, -- 'sms' or 'email'
  subject      text,
  body         text NOT NULL,
  is_active    boolean DEFAULT true,
  created_at   timestamptz DEFAULT now()
);

CREATE TABLE notifications (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id      uuid REFERENCES clinics(id) NOT NULL,
  patient_id     uuid REFERENCES patients(id),
  appointment_id uuid REFERENCES appointments(id),
  type           text NOT NULL, -- 'sms' or 'email'
  recipient      text NOT NULL,
  subject        text,
  body           text NOT NULL,
  status         text DEFAULT 'pending', -- 'pending', 'delivered', 'failed'
  scheduled_for  timestamptz DEFAULT now(),
  sent_at        timestamptz,
  provider_id    text,
  error_message  text,
  retry_count    integer DEFAULT 0,
  created_at     timestamptz DEFAULT now()
);

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view their clinic's notifications" ON notifications
  FOR SELECT USING (clinic_id = (auth.jwt() ->> 'clinic_id')::uuid);

ALTER TABLE notification_templates ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view their clinic's notification templates" ON notification_templates
  FOR SELECT USING (clinic_id = (auth.jwt() ->> 'clinic_id')::uuid);

-- Performance Indexes
CREATE INDEX IF NOT EXISTS idx_appointments_clinic_time ON appointments(clinic_id, start_time);
CREATE INDEX IF NOT EXISTS idx_patients_clinic_phone ON patients(clinic_id, phone);
CREATE INDEX IF NOT EXISTS idx_notifications_status_time ON notifications(status, scheduled_for);
CREATE INDEX IF NOT EXISTS idx_calls_clinic_created ON calls(clinic_id, created_at);
