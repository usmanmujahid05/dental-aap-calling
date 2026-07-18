import { supabaseAdmin } from '../../lib/supabase/admin';
import { sendSms } from './sms';
import { sendEmail } from './email';

export class NotificationScheduler {
  private timer: NodeJS.Timeout | null = null;
  private isRunning = false;

  start(intervalMs = 60000) { // Default every 60 seconds
    if (this.timer) return;
    this.timer = setInterval(() => this.processPendingNotifications(), intervalMs);
    console.log('Notification scheduler started.');
    // Run once immediately
    this.processPendingNotifications();
  }

  stop() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  async processPendingNotifications() {
    if (this.isRunning) return;
    this.isRunning = true;

    try {
      if (process.env.VITE_SUPABASE_URL === undefined || process.env.VITE_SUPABASE_URL.includes('placeholder')) {
         // Silently skip if no real supabase is configured
         this.isRunning = false;
         return;
      }
      
      // Find pending notifications that are due
      const { data: notifications, error } = await supabaseAdmin
        .from('notifications')
        .select(`
          *,
          patients ( full_name ),
          clinics ( name, timezone, notification_settings ),
          appointments ( service_type, starts_at, ends_at )
        `)
        .eq('status', 'pending')
        .lte('scheduled_for', new Date().toISOString())
        .limit(50);

      if (error) throw error;

      if (!notifications || notifications.length === 0) {
        this.isRunning = false;
        return;
      }

      for (const notification of notifications) {
        await this.processSingleNotification(notification);
      }
    } catch (err) {
      console.error('Error processing notifications:', err);
    } finally {
      this.isRunning = false;
    }
  }

  private async processSingleNotification(notification: any) {
    try {
      // 1. Resolve template if needed
      let messageBody = notification.body;
      let subject = notification.subject;

      if (messageBody.startsWith('template:')) {
        const templateName = messageBody.replace('template:', '');
        const { data: template, error: tmplError } = await supabaseAdmin
          .from('notification_templates')
          .select('body, subject')
          .eq('clinic_id', notification.clinic_id)
          .eq('name', templateName)
          .eq('type', notification.type)
          .eq('is_active', true)
          .single();

        if (tmplError || !template) {
          // If no custom template exists, fall back to default text based on the name
          messageBody = this.getDefaultTemplate(templateName);
        } else {
          messageBody = template.body;
          if (template.subject) subject = template.subject;
        }

        // Apply placeholders
        messageBody = this.replacePlaceholders(messageBody, notification);
        if (subject) {
          subject = this.replacePlaceholders(subject, notification);
        }
      }

      // 2. Dispatch
      let result;
      if (notification.type === 'sms') {
        result = await sendSms(notification.recipient, messageBody);
      } else if (notification.type === 'email') {
        result = await sendEmail(notification.recipient, subject || 'Notification', messageBody);
      }

      // 3. Mark delivered
      await supabaseAdmin
        .from('notifications')
        .update({
          status: 'delivered',
          provider_id: result?.providerId || 'mock_id',
          sent_at: new Date().toISOString(),
          body: messageBody, // save the rendered body
          subject: subject
        })
        .eq('id', notification.id);

    } catch (err: any) {
      console.error(`Failed to send notification ${notification.id}:`, err);
      // Mark failed or retry
      const newRetryCount = (notification.retry_count || 0) + 1;
      const status = newRetryCount >= 3 ? 'failed' : 'pending';
      const scheduledFor = new Date(Date.now() + 5 * 60000).toISOString(); // retry in 5 mins

      await supabaseAdmin
        .from('notifications')
        .update({
          status: status,
          error_message: err.message,
          retry_count: newRetryCount,
          scheduled_for: status === 'pending' ? scheduledFor : notification.scheduled_for
        })
        .eq('id', notification.id);
    }
  }

  private replacePlaceholders(text: string, notification: any): string {
    let result = text;
    const patientName = notification.patients?.full_name || 'Patient';
    const clinicName = notification.clinics?.name || 'Clinic';
    
    // Formatting date and time
    let dateStr = 'unknown date';
    let timeStr = 'unknown time';
    if (notification.appointments?.starts_at) {
      const startsAt = new Date(notification.appointments.starts_at);
      // Simple format for now, ignoring timezone edge cases for brevity
      dateStr = startsAt.toLocaleDateString();
      timeStr = startsAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }

    result = result.replace(/{{patient_name}}/g, patientName);
    result = result.replace(/{{clinic_name}}/g, clinicName);
    result = result.replace(/{{appointment_date}}/g, dateStr);
    result = result.replace(/{{appointment_time}}/g, timeStr);
    return result;
  }

  private getDefaultTemplate(templateName: string): string {
    switch (templateName) {
      case 'appointment_confirmation':
        return 'Hi {{patient_name}}, your appointment at {{clinic_name}} is confirmed for {{appointment_date}} at {{appointment_time}}.';
      case 'appointment_reminder_24h':
      case 'appointment_reminder_2h':
        return 'Reminder: You have an appointment at {{clinic_name}} on {{appointment_date}} at {{appointment_time}}.';
      case 'appointment_rescheduled':
        return 'Your appointment at {{clinic_name}} has been rescheduled to {{appointment_date}} at {{appointment_time}}.';
      case 'appointment_cancelled':
        return 'Your appointment at {{clinic_name}} has been cancelled. Please contact us if this was a mistake.';
      case 'missed_call_followup':
        return 'Hi from {{clinic_name}}, we missed your call. How can we help you today? You can reply to this message or call us back.';
      default:
        return 'You have a new notification from {{clinic_name}}';
    }
  }
}
