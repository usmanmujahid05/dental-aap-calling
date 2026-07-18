-- ============ NOTIFICATION TEMPLATES ============
CREATE TABLE notification_templates (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id   uuid REFERENCES clinics(id) NOT NULL,
  name        text NOT NULL, -- e.g., 'appointment_confirmation'
  type        text CHECK (type IN ('sms', 'email')),
  subject     text, -- For emails
  body        text NOT NULL,
  is_active   boolean DEFAULT true,
  created_at  timestamptz DEFAULT now(),
  updated_at  timestamptz DEFAULT now(),
  UNIQUE(clinic_id, name, type)
);

-- ============ NOTIFICATIONS ============
CREATE TABLE notifications (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id      uuid REFERENCES clinics(id) NOT NULL,
  patient_id     uuid REFERENCES patients(id),
  appointment_id uuid REFERENCES appointments(id),
  type           text CHECK (type IN ('sms', 'email')),
  recipient      text NOT NULL, -- phone number or email address
  subject        text,
  body           text NOT NULL, -- can be a template reference like 'template:appointment_confirmation'
  status         text CHECK (status IN ('pending', 'sent', 'failed', 'delivered')),
  provider_id    text, -- e.g., Twilio SID or SendGrid ID
  error_message  text,
  retry_count    int DEFAULT 0,
  scheduled_for  timestamptz DEFAULT now(),
  sent_at        timestamptz,
  created_at     timestamptz DEFAULT now(),
  updated_at     timestamptz DEFAULT now()
);

-- Update clinics with notification settings
ALTER TABLE clinics ADD COLUMN notification_settings jsonb DEFAULT '{"reminders_enabled": true, "reminder_hours_before": [24, 2]}';

-- RLS
ALTER TABLE notification_templates ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view and edit their clinic's templates" ON notification_templates
  FOR ALL USING (clinic_id = (auth.jwt() ->> 'clinic_id')::uuid);

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view and edit their clinic's notifications" ON notifications
  FOR ALL USING (clinic_id = (auth.jwt() ->> 'clinic_id')::uuid);

-- ============ NOTIFICATION TRIGGERS ============
CREATE OR REPLACE FUNCTION schedule_appointment_notifications()
RETURNS TRIGGER AS $$
DECLARE
  v_phone text;
  v_email text;
BEGIN
  -- Get patient contact info
  SELECT phone, email INTO v_phone, v_email FROM patients WHERE id = NEW.patient_id;

  -- If new appointment created
  IF (TG_OP = 'INSERT' AND NEW.status IN ('scheduled', 'confirmed')) THEN
    -- Schedule confirmation SMS immediately
    IF v_phone IS NOT NULL THEN
      INSERT INTO notifications (clinic_id, patient_id, appointment_id, type, recipient, status, scheduled_for, body)
      VALUES (NEW.clinic_id, NEW.patient_id, NEW.id, 'sms', v_phone, 'pending', now(), 'template:appointment_confirmation');
      
      -- Schedule 24h reminder
      INSERT INTO notifications (clinic_id, patient_id, appointment_id, type, recipient, status, scheduled_for, body)
      VALUES (NEW.clinic_id, NEW.patient_id, NEW.id, 'sms', v_phone, 'pending', NEW.starts_at - interval '24 hours', 'template:appointment_reminder_24h');

      -- Schedule 2h reminder
      INSERT INTO notifications (clinic_id, patient_id, appointment_id, type, recipient, status, scheduled_for, body)
      VALUES (NEW.clinic_id, NEW.patient_id, NEW.id, 'sms', v_phone, 'pending', NEW.starts_at - interval '2 hours', 'template:appointment_reminder_2h');
    END IF;
    
    -- Schedule confirmation Email immediately
    IF v_email IS NOT NULL THEN
      INSERT INTO notifications (clinic_id, patient_id, appointment_id, type, recipient, status, scheduled_for, subject, body)
      VALUES (NEW.clinic_id, NEW.patient_id, NEW.id, 'email', v_email, 'pending', now(), 'Appointment Confirmation', 'template:appointment_confirmation_email');
    END IF;
      
  -- If rescheduled
  ELSIF (TG_OP = 'UPDATE' AND NEW.status = 'rescheduled' AND OLD.status != 'rescheduled') THEN
    IF v_phone IS NOT NULL THEN
      INSERT INTO notifications (clinic_id, patient_id, appointment_id, type, recipient, status, scheduled_for, body)
      VALUES (NEW.clinic_id, NEW.patient_id, NEW.id, 'sms', v_phone, 'pending', now(), 'template:appointment_rescheduled');
    END IF;
      
  -- If cancelled
  ELSIF (TG_OP = 'UPDATE' AND NEW.status = 'cancelled' AND OLD.status != 'cancelled') THEN
    IF v_phone IS NOT NULL THEN
      INSERT INTO notifications (clinic_id, patient_id, appointment_id, type, recipient, status, scheduled_for, body)
      VALUES (NEW.clinic_id, NEW.patient_id, NEW.id, 'sms', v_phone, 'pending', now(), 'template:appointment_cancelled');
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER appointment_notifications_trigger
AFTER INSERT OR UPDATE ON appointments
FOR EACH ROW
EXECUTE FUNCTION schedule_appointment_notifications();


-- ============ CALL TRIGGERS ============
CREATE OR REPLACE FUNCTION schedule_call_notifications()
RETURNS TRIGGER AS $$
BEGIN
  -- We assume patient matching has been done, or we just send to from_number
  IF (TG_OP = 'UPDATE' AND NEW.status = 'completed' AND NEW.outcome IN ('missed', 'voicemail') AND (OLD.outcome IS NULL OR OLD.outcome NOT IN ('missed', 'voicemail'))) THEN
    
    -- Schedule missed call SMS immediately
    IF NEW.from_number IS NOT NULL THEN
      INSERT INTO notifications (clinic_id, patient_id, type, recipient, status, scheduled_for, body)
      VALUES (NEW.clinic_id, NEW.patient_id, 'sms', NEW.from_number, 'pending', now(), 'template:missed_call_followup');
    END IF;

  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER call_notifications_trigger
AFTER UPDATE ON calls
FOR EACH ROW
EXECUTE FUNCTION schedule_call_notifications();

-- Clean up pending notifications if appointment is rescheduled or cancelled
CREATE OR REPLACE FUNCTION cleanup_stale_notifications()
RETURNS TRIGGER AS $$
BEGIN
  IF (TG_OP = 'UPDATE' AND NEW.status IN ('rescheduled', 'cancelled')) THEN
    DELETE FROM notifications 
    
    WHERE appointment_id = NEW.id 
      AND status = 'pending' 
      AND body IN ('template:appointment_confirmation', 'template:appointment_reminder_24h', 'template:appointment_reminder_2h');
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER cleanup_stale_notifications_trigger
AFTER UPDATE ON appointments
FOR EACH ROW
EXECUTE FUNCTION cleanup_stale_notifications();
