import { describe, it, expect, beforeEach } from 'vitest';
import db from '../db';
import * as paymentService from './paymentService';
import * as creditService from './creditService';

const TEST_USER_ID = 'test-user-payment';

beforeEach(() => {
  db.exec('DELETE FROM payment_sessions; DELETE FROM credits; DELETE FROM users;');
  db.prepare('INSERT INTO users (id, email, password_hash, created_at) VALUES (?, ?, ?, ?)').run(
    TEST_USER_ID, 'payment@example.com', 'hash', Date.now()
  );
  db.prepare('INSERT INTO credits (user_id, balance) VALUES (?, ?)').run(TEST_USER_ID, 20);
  process.env.DEMO_OTP_DEBUG = 'true';
});

describe('paymentService', () => {
  it('createSession returns a sessionId', async () => {
    const result = await paymentService.createSession(TEST_USER_ID, '1234567890', 50);
    expect(result.sessionId).toBeTruthy();
  });

  it('submitOTP with valid OTP succeeds and adds credits', async () => {
    const result = await paymentService.createSession(TEST_USER_ID, '1234567890', 50);
    const otp = result.otp!;

    await paymentService.submitOTP(result.sessionId, otp);

    const balance = await creditService.getBalance(TEST_USER_ID);
    expect(balance).toBe(70); // 20 initial + 50 added
  });

  it('submitOTP with invalid OTP throws', async () => {
    const result = await paymentService.createSession(TEST_USER_ID, '1234567890', 50);
    await expect(paymentService.submitOTP(result.sessionId, '000000')).rejects.toThrow('Invalid OTP');
  });

  it('submitOTP with expired OTP throws', async () => {
    const result = await paymentService.createSession(TEST_USER_ID, '1234567890', 50);
    // Manually expire the session
    db.prepare('UPDATE payment_sessions SET expires_at = ? WHERE id = ?').run(Date.now() - 1000, result.sessionId);
    await expect(paymentService.submitOTP(result.sessionId, result.otp!)).rejects.toThrow('OTP has expired');
  });

  it('getStatus returns correct status', async () => {
    const result = await paymentService.createSession(TEST_USER_ID, '1234567890', 50);
    const status = await paymentService.getStatus(result.sessionId);
    expect(status).toBe('pending');
  });
});
