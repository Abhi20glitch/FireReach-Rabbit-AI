import { Router, Request, Response } from 'express';
import { requireAuth } from '../middleware/auth';
import * as historyService from '../services/historyService';
import { AuthenticatedRequest } from '../types';

const router = Router();

// GET /api/history
router.get('/', requireAuth, async (req: Request, res: Response): Promise<void> => {
  const { userId } = req as AuthenticatedRequest;
  try {
    const runs = await historyService.getRuns(userId);
    res.json(runs);
  } catch {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/history
router.post('/', requireAuth, async (req: Request, res: Response): Promise<void> => {
  const { userId } = req as AuthenticatedRequest;
  const { icpQuery, mode, result } = req.body;
  try {
    const id = await historyService.saveRun(userId, icpQuery, mode, result);
    res.status(201).json({ id });
  } catch {
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
