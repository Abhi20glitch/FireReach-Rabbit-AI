import { v4 as uuidv4 } from 'uuid';
import db from '../db';
import * as creditService from './creditService';

const OTP_EXPIRY_MS = 10 * 60 * 1000; // 10 minutes

function generateOtp(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export async function createSession(
  userId: string,
  phone: string,
  credits: number
): Promise<{ sessionId: string; otp?: string }> {
  const id = uuidv4();
  const otp = generateOtp();
  const now = Date.now();
  const expiresAt = now + OTP_EXPIRY_MS;

  db.prepare(
    'INSERT INTO payment_sessions (id, user_id, otp, credits, status, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
  ).run(id, userId, otp, credits, 'pending', now, expiresAt);

  if (process.env.DEMO_OTP_DEBUG === 'true') {
    console.log(`[DEMO OTP] sessionId=${id} otp=${otp} phone=${phone}`);
    return { sessionId: id, otp };
  }

  return { sessionId: id };
}

export async function submitOTP(sessionId: string, otp: string): Promise<void> {
  const row = db
    .prepare('SELECT * FROM payment_sessions WHERE id = ?')
    .get(sessionId) as {
    id: string;
    user_id: string;
    otp: string;
    credits: number;
    status: string;
    expires_at: number;
  } | undefined;

  if (!row) throw new Error('Session not found');
  if (row.status !== 'pending') throw new Error('Session already completed or invalid');
  if (Date.now() > row.expires_at) throw new Error('OTP has expired');
  if (row.otp !== otp) throw new Error('Invalid OTP');

  await creditService.addCredits(row.user_id, row.credits);
  db.prepare("UPDATE payment_sessions SET status = 'completed' WHERE id = ?").run(sessionId);
}

export async function getStatus(sessionId: string): Promise<string> {
  const row = db
    .prepare('SELECT status FROM payment_sessions WHERE id = ?')
    .get(sessionId) as { status: string } | undefined;

  if (!row) throw new Error('Session not found');
  return row.status;
}
