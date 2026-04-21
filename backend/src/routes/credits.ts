import { Router, Request, Response } from 'express';
import { requireAuth } from '../middleware/auth';
import * as creditService from '../services/creditService';
import { AuthenticatedRequest } from '../types';

const router = Router();

// GET /api/credits
router.get('/', requireAuth, async (req: Request, res: Response): Promise<void> => {
  const { userId } = req as AuthenticatedRequest;
  try {
    const balance = await creditService.getBalance(userId);
    res.json({ balance });
  } catch (err: unknown) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
