import { Router, Request, Response } from 'express';
import { requireAuth } from '../middleware/auth';
import * as paymentService from '../services/paymentService';
import { AuthenticatedRequest } from '../types';

const router = Router();

// POST /api/payments/demo/create
router.post('/demo/create', requireAuth, async (req: Request, res: Response): Promise<void> => {
  const { userId } = req as AuthenticatedRequest;
  const { phone, credits = 50 } = req.body;
  try {
    const result = await paymentService.createSession(userId, phone, credits);
    res.status(201).json({ sessionId: result.sessionId });
  } catch {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/payments/demo/:id/submit
router.post('/demo/:id/submit', requireAuth, async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  const { otp } = req.body;
  try {
    await paymentService.submitOTP(id, otp);
    res.json({ success: true });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    res.status(400).json({ error: msg });
  }
});

// GET /api/payments/demo/:id/status
router.get('/demo/:id/status', requireAuth, async (req: Request, res: Response): Promise<void> => {
  const { id } = req.params;
  try {
    const status = await paymentService.getStatus(id);
    res.json({ status });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    res.status(404).json({ error: msg });
  }
});

export default router;
