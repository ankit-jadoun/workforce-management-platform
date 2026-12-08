import { Router } from 'express';
import { getDatabaseStatus } from '../../config/database.js';

export const healthRouter = Router();

healthRouter.get('/', (_req, res) => {
  const database = getDatabaseStatus();
  const status = database === 'connected' ? 'ok' : 'degraded';

  res.status(status === 'ok' ? 200 : 503).json({
    success: status === 'ok',
    data: { status, database, uptimeSeconds: Math.floor(process.uptime()) },
  });
});
