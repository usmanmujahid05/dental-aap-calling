// Note: In production, import Nodemailer or SendGrid here
// import sgMail from '@sendgrid/mail';

export async function sendEmail(to: string, subject: string, body: string) {
  console.log(`[EMAIL] Sending to ${to} | Subject: ${subject} | Body: ${body}`);
  
  // Simulate Email API call
  // sgMail.setApiKey(process.env.SENDGRID_API_KEY!);
  // const msg = { to, from: 'test@example.com', subject, text: body };
  // await sgMail.send(msg);
  
  return { providerId: `mock_email_${Date.now()}` };
}
