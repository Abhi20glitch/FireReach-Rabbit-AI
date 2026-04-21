import { Router, Request, Response } from 'express';
import { requireAuth } from '../middleware/auth';
import * as creditService from '../services/creditService';
import * as pipelineService from '../services/pipelineService';
import * as emailService from '../services/emailService';
import * as historyService from '../services/historyService';
import { AuthenticatedRequest, IcpInput, Company } from '../types';

const router = Router();

// POST /run-agent
router.post('/run-agent', requireAuth, async (req: Request, res: Response): Promise<void> => {
  const { userId } = req as AuthenticatedRequest;
  const { icpInput } = req.body as { icpInput: IcpInput };
  const stream = req.query['stream'] === 'true';

  const creditCost = icpInput.mode === 'manual' ? 5 : 10;

  try {
    await creditService.deductCredits(userId, creditCost);
  } catch {
    res.status(402).json({ error: 'Insufficient credits' });
    return;
  }

  if (stream) {
    await pipelineService.runStreaming(icpInput, res, userId);
  } else {
    try {
      const result = await pipelineService.runSync(icpInput, userId);
      res.json(result);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      res.status(500).json({ error: msg });
    }
  }
});

// POST /select-company
router.post('/select-company', requireAuth, async (req: Request, res: Response): Promise<void> => {
  const { userId } = req as AuthenticatedRequest;
  const { icpInput, selectedCompany } = req.body as { icpInput: IcpInput; selectedCompany: Company };

  try {
    const result = await pipelineService.runStages6And7(selectedCompany, icpInput, userId);
    res.json(result);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    res.status(500).json({ error: msg });
  }
});

// POST /send-email
router.post('/send-email', requireAuth, async (req: Request, res: Response): Promise<void> => {
  const { to, subject, body, runId } = req.body as {
    to: string;
    subject: string;
    body: string;
    runId: string;
  };

  try {
    await emailService.sendEmail(to, subject, body);
    await historyService.markEmailSent(runId);
    res.json({ success: true });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    res.status(500).json({ error: msg });
  }
});

export default router;
