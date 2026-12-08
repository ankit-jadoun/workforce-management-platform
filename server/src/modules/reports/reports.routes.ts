import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth.middleware.js';
import { exportReportController, reportsController } from './reports.controller.js';

export const reportsRouter = Router();
reportsRouter.use(authenticate, authorize('super_admin', 'hr_manager'));
reportsRouter.get('/', reportsController);
reportsRouter.get('/export', exportReportController);
