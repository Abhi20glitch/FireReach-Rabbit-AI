import { describe, it, expect, beforeEach } from 'vitest';
import db from '../db';
import * as authService from './authService';

// Set JWT_SECRET for tests
process.env.JWT_SECRET = 'test-secret-key';

beforeEach(() => {
  db.exec('DELETE FROM credits; DELETE FROM users;');
});

describe('authService', () => {
  it('signup returns token and user with 20 credits', async () => {
    const result = await authService.signup('test@example.com', 'password123');
    expect(result.token).toBeTruthy();
    expect(result.user.email).toBe('test@example.com');
    expect(result.user.id).toBeTruthy();

    const credits = db.prepare('SELECT balance FROM credits WHERE user_id = ?').get(result.user.id) as { balance: number };
    expect(credits.balance).toBe(20);
  });

  it('duplicate email throws UNIQUE constraint error', async () => {
    await authService.signup('dup@example.com', 'password123');
    await expect(authService.signup('dup@example.com', 'password456')).rejects.toThrow();
  });

  it('login success returns token and user', async () => {
    await authService.signup('login@example.com', 'mypassword');
    const result = await authService.login('login@example.com', 'mypassword');
    expect(result.token).toBeTruthy();
    expect(result.user.email).toBe('login@example.com');
  });

  it('login with invalid credentials throws', async () => {
    await authService.signup('user@example.com', 'correctpass');
    await expect(authService.login('user@example.com', 'wrongpass')).rejects.toThrow('Invalid credentials');
  });

  it('login with non-existent email throws', async () => {
    await expect(authService.login('nobody@example.com', 'pass')).rejects.toThrow('Invalid credentials');
  });
});
