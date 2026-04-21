import { describe, it, expect, beforeEach } from 'vitest';
import db from '../db';
import * as historyService from './historyService';

const TEST_USER_ID = 'test-user-history';

beforeEach(() => {
  db.exec('DELETE FROM runs; DELETE FROM credits; DELETE FROM users;');
  db.prepare('INSERT INTO users (id, email, password_hash, created_at) VALUES (?, ?, ?, ?)').run(
    TEST_USER_ID, 'history@example.com', 'hash', Date.now()
  );
});

describe('historyService', () => {
  it('saveRun persists a record', async () => {
    const id = await historyService.saveRun(TEST_USER_ID, 'SaaS companies', 'auto', { companies: [] });
    expect(id).toBeTruthy();

    const row = db.prepare('SELECT * FROM runs WHERE id = ?').get(id) as { id: string; icp_query: string } | undefined;
    expect(row).toBeDefined();
    expect(row!.icp_query).toBe('SaaS companies');
  });

  it('getRuns returns in reverse chronological order', async () => {
    const id1 = await historyService.saveRun(TEST_USER_ID, 'first', 'auto', {});
    // Small delay to ensure different timestamps
    await new Promise((r) => setTimeout(r, 5));
    const id2 = await historyService.saveRun(TEST_USER_ID, 'second', 'manual', {});

    const runs = await historyService.getRuns(TEST_USER_ID);
    expect(runs.length).toBe(2);
    expect(runs[0].id).toBe(id2);
    expect(runs[1].id).toBe(id1);
  });

  it('markEmailSent updates the record', async () => {
    const id = await historyService.saveRun(TEST_USER_ID, 'query', 'auto', {});
    await historyService.markEmailSent(id);

    const row = db.prepare('SELECT email_sent FROM runs WHERE id = ?').get(id) as { email_sent: number };
    expect(row.email_sent).toBe(1);
  });
});
