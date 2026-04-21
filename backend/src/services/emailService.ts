import nodemailer from 'nodemailer';

export async function sendEmail(to: string, subject: string, body: string): Promise<void> {
  const senderEmail = process.env.SENDER_EMAIL;
  const appPassword = process.env.SENDER_EMAIL_APP_PASSWORD;

  if (!senderEmail || !appPassword) {
    throw new Error('SENDER_EMAIL and SENDER_EMAIL_APP_PASSWORD environment variables must be set');
  }

  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: senderEmail,
      pass: appPassword,
    },
  });

  try {
    await transporter.sendMail({
      from: senderEmail,
      to,
      subject,
      text: body,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(`Failed to send email: ${msg}`);
  }
}
