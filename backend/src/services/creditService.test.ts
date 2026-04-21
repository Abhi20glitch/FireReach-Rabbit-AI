import { describe, it, expect, beforeEach } from 'vitest';
import db from '../db';
import * as creditService from './creditService';

// Ensure a test user exists
const TEST_USER_ID = 'test-user-credit';

beforeEach(() => {
  db.exec('DELETE FROM credits; DELETE FROM users;');
  db.prepare('INSERT INTO users (id, email, password_hash, created_at) VALUES (?, ?, ?, ?)').run(
    TEST_USER_ID, 'credit@example.com', 'hash', Date.now()
  );
});

describe('creditService', () => {
  it('initializeCredits sets balance to 20', async () => {
    await creditService.initializeCredits(TEST_USER_ID);
    const balance = await creditService.getBalance(TEST_USER_ID);
    expect(balance).toBe(20);
  });

  it('getBalance returns correct balance', async () => {
    await creditService.initializeCredits(TEST_USER_ID);
    const balance = await creditService.getBalance(TEST_USER_ID);
    expect(balance).toBe(20);
  });

  it('deductCredits reduces balance', async () => {
    await creditService.initializeCredits(TEST_USER_ID);
    await creditService.deductCredits(TEST_USER_ID, 5);
    const balance = await creditService.getBalance(TEST_USER_ID);
    expect(balance).toBe(15);
  });

  it('deductCredits throws on insufficient balance', async () => {
    await creditService.initializeCredits(TEST_USER_ID);
    await expect(creditService.deductCredits(TEST_USER_ID, 100)).rejects.toThrow('Insufficient credits');
  });

  it('addCredits increases balance', async () => {
    await creditService.initializeCredits(TEST_USER_ID);
    await creditService.addCredits(TEST_USER_ID, 30);
    const balance = await creditService.getBalance(TEST_USER_ID);
    expect(balance).toBe(50);
  });
});
