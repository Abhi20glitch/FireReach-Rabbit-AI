import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import './db'; // initialize DB and run migrations on startup

import authRoutes from './routes/auth';
import creditRoutes from './routes/credits';
import historyRoutes from './routes/history';
import paymentRoutes from './routes/payments';
import runRoutes from './routes/run';

const app = express();
const PORT = process.env.PORT ?? 3001;

app.use(cors());
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/auth', authRoutes);
app.use('/api/credits', creditRoutes);
app.use('/api/history', historyRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/', runRoutes);

app.listen(PORT, () => {
  console.log(`FireReach backend listening on port ${PORT}`);
});

export default app;
