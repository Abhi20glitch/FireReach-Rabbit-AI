import db from '../db';

const INITIAL_CREDITS = 20;

export async function initializeCredits(userId: string): Promise<void> {
  db.prepare('INSERT INTO credits (user_id, balance) VALUES (?, ?)').run(userId, INITIAL_CREDITS);
}

export async function getBalance(userId: string): Promise<number> {
  const row = db.prepare('SELECT balance FROM credits WHERE user_id = ?').get(userId) as { balance: number } | undefined;
  return row?.balance ?? 0;
}

export async function deductCredits(userId: string, amount: number): Promise<void> {
  const row = db.prepare('SELECT balance FROM credits WHERE user_id = ?').get(userId) as { balance: number } | undefined;
  if (!row || row.balance < amount) {
    throw new Error('Insufficient credits');
  }
  db.prepare('UPDATE credits SET balance = balance - ? WHERE user_id = ?').run(amount, userId);
}

export async function addCredits(userId: string, amount: number): Promise<void> {
  db.prepare('UPDATE credits SET balance = balance + ? WHERE user_id = ?').run(amount, userId);
}
