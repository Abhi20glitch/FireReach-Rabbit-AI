import { v4 as uuidv4 } from 'uuid';
import db from '../db';

export interface RunRecord {
  id: string;
  userId: string;
  createdAt: number;
  icpQuery: string;
  mode: string;
  result: unknown;
  emailSent: boolean;
  status: string;
}

export async function saveRun(
  userId: string,
  icpQuery: string,
  mode: string,
  result: unknown
): Promise<string> {
  const id = uuidv4();
  const createdAt = Date.now();
  db.prepare(
    'INSERT INTO runs (id, user_id, created_at, icp_query, mode, result, email_sent, status) VALUES (?, ?, ?, ?, ?, ?, 0, ?)'
  ).run(id, userId, createdAt, icpQuery, mode, JSON.stringify(result), 'completed');
  return id;
}

export async function getRuns(userId: string): Promise<RunRecord[]> {
  const rows = db
    .prepare('SELECT * FROM runs WHERE user_id = ? ORDER BY created_at DESC')
    .all(userId) as Array<{
    id: string;
    user_id: string;
    created_at: number;
    icp_query: string;
    mode: string;
    result: string | null;
    email_sent: number;
    status: string;
  }>;

  return rows.map((row) => ({
    id: row.id,
    userId: row.user_id,
    createdAt: row.created_at,
    icpQuery: row.icp_query,
    mode: row.mode,
    result: row.result ? JSON.parse(row.result) : null,
    emailSent: row.email_sent === 1,
    status: row.status,
  }));
}

export async function markEmailSent(runId: string): Promise<void> {
  db.prepare('UPDATE runs SET email_sent = 1 WHERE id = ?').run(runId);
}
