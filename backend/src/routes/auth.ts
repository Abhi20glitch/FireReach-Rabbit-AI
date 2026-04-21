import { Router, Request, Response } from 'express';
import * as authService from '../services/authService';
import { requireAuth } from '../middleware/auth';
import { AuthenticatedRequest } from '../types';

const router = Router();

// POST /api/auth/signup
router.post('/signup', async (req: Request, res: Response): Promise<void> => {
  const { email, password } = req.body;

  if (!email || typeof email !== 'string' || !email.includes('@') ||
      !password || typeof password !== 'string' || password.length < 1) {
    res.status(422).json({ error: 'Email and password are required' });
    return;
  }

  try {
    const result = await authService.signup(email, password);
    res.status(201).json(result);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    if (message.includes('UNIQUE constraint failed') || message.includes('duplicate')) {
      res.status(409).json({ error: 'Email already in use' });
    } else {
      res.status(500).json({ error: 'Internal server error' });
    }
  }
});

// POST /api/auth/login
router.post('/login', async (req: Request, res: Response): Promise<void> => {
  const { email, password } = req.body;

  if (!email || !password) {
    res.status(422).json({ error: 'Email and password are required' });
    return;
  }

  try {
    const result = await authService.login(email, password);
    res.json(result);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    if (message === 'Invalid credentials') {
      res.status(401).json({ error: 'Invalid credentials' });
    } else {
      res.status(500).json({ error: 'Internal server error' });
    }
  }
});

// GET /api/auth/me
router.get('/me', requireAuth, async (req: Request, res: Response): Promise<void> => {
  const { userId } = req as AuthenticatedRequest;

  try {
    const user = await authService.getProfile(userId);
    res.json({ user });
  } catch {
    res.status(404).json({ error: 'User not found' });
  }
});

export default router;
