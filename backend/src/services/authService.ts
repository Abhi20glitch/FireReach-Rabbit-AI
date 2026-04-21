import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import db from '../db';
import * as creditService from './creditService';
import { User } from '../types';

const BCRYPT_ROUNDS = 12;
const JWT_EXPIRY = '7d';

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_SECRET environment variable is not set');
  return secret;
}

function rowToUser(row: { id: string; email: string; created_at: number }): User {
  return { id: row.id, email: row.email, createdAt: row.created_at };
}

export async function signup(email: string, password: string): Promise<{ token: string; user: User }> {
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const id = uuidv4();
  const createdAt = Date.now();

  db.prepare('INSERT INTO users (id, email, password_hash, created_at) VALUES (?, ?, ?, ?)').run(
    id, email, passwordHash, createdAt
  );

  await creditService.initializeCredits(id);

  const user: User = { id, email, createdAt };
  const token = jwt.sign({ userId: id }, getJwtSecret(), { expiresIn: JWT_EXPIRY });

  return { token, user };
}

export async function login(email: string, password: string): Promise<{ token: string; user: User }> {
  const row = db.prepare('SELECT id, email, password_hash, created_at FROM users WHERE email = ?').get(email) as
    | { id: string; email: string; password_hash: string; created_at: number }
    | undefined;

  if (!row) throw new Error('Invalid credentials');

  const valid = await bcrypt.compare(password, row.password_hash);
  if (!valid) throw new Error('Invalid credentials');

  const user = rowToUser(row);
  const token = jwt.sign({ userId: user.id }, getJwtSecret(), { expiresIn: JWT_EXPIRY });

  return { token, user };
}

export async function getProfile(userId: string): Promise<User> {
  const row = db.prepare('SELECT id, email, created_at FROM users WHERE id = ?').get(userId) as
    | { id: string; email: string; created_at: number }
    | undefined;

  if (!row) throw new Error('User not found');
  return rowToUser(row);
}

export function verifyToken(token: string): { userId: string } {
  const payload = jwt.verify(token, getJwtSecret()) as { userId: string };
  return { userId: payload.userId };
}
