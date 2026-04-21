import { describe, it, expect, vi, beforeEach } from 'vitest';
import nodemailer from 'nodemailer';

vi.mock('nodemailer');

const mockSendMail = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  process.env.SENDER_EMAIL = 'sender@example.com';
  process.env.SENDER_EMAIL_APP_PASSWORD = 'app-password';

  vi.mocked(nodemailer.createTransport).mockReturnValue({
    sendMail: mockSendMail,
  } as unknown as nodemailer.Transporter);
});

describe('emailService', () => {
  it('sendEmail calls transporter.sendMail with correct params', async () => {
    mockSendMail.mockResolvedValue({ messageId: 'test-id' });

    const { sendEmail } = await import('./emailService');
    await sendEmail('recipient@example.com', 'Test Subject', 'Test body');

    expect(mockSendMail).toHaveBeenCalledWith({
      from: 'sender@example.com',
      to: 'recipient@example.com',
      subject: 'Test Subject',
      text: 'Test body',
    });
  });

  it('sendEmail throws on SMTP failure', async () => {
    mockSendMail.mockRejectedValue(new Error('SMTP connection refused'));

    const { sendEmail } = await import('./emailService');
    await expect(sendEmail('recipient@example.com', 'Subject', 'Body')).rejects.toThrow(
      'Failed to send email: SMTP connection refused'
    );
  });
});
