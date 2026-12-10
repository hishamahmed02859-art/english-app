import { env, emailSenderConfigured, EMAIL_NOT_CONFIGURED_MESSAGE } from '../config/env';

export interface SendResult {
  sent: boolean;
  /** True when the flow is complete but no sender key exists yet. */
  deliveryConfigured: boolean;
  message?: string;
}

/**
 * The single place email leaves the app. Until a sender key exists the flow still
 * runs end to end; this function reports that nothing was delivered instead of
 * pretending, and the API passes that on so the screen can say it plainly.
 */
export async function sendEmail(to: string, subject: string, text: string): Promise<SendResult> {
  if (!emailSenderConfigured) {
    console.log(`[email] not configured; would have sent "${subject}" to ${to}`);
    return { sent: false, deliveryConfigured: false, message: EMAIL_NOT_CONFIGURED_MESSAGE };
  }

  try {
    if (env.EMAIL_PROVIDER === 'brevo') {
      const response = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': env.EMAIL_API_KEY,
          'Content-Type': 'application/json',
          accept: 'application/json',
        },
        body: JSON.stringify({
          sender: { email: env.EMAIL_FROM_ADDRESS, name: env.EMAIL_FROM_NAME },
          to: [{ email: to }],
          subject,
          textContent: text,
        }),
      });
      if (!response.ok) {
        const body = await response.text();
        console.warn(`[email] brevo refused the message (${response.status}): ${body.slice(0, 200)}`);
        return { sent: false, deliveryConfigured: true, message: 'The email provider refused the message.' };
      }
      return { sent: true, deliveryConfigured: true };
    }

    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.EMAIL_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: `${env.EMAIL_FROM_NAME} <${env.EMAIL_FROM_ADDRESS}>`,
        to: [to],
        subject,
        text,
      }),
    });
    if (!response.ok) {
      const body = await response.text();
      console.warn(`[email] resend refused the message (${response.status}): ${body.slice(0, 200)}`);
      return { sent: false, deliveryConfigured: true, message: 'The email provider refused the message.' };
    }
    return { sent: true, deliveryConfigured: true };
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    console.warn(`[email] send failed: ${reason}`);
    return { sent: false, deliveryConfigured: true, message: 'The email could not be sent right now.' };
  }
}
