import { Router } from 'express';
import { authenticate, requireSameOrigin } from '../../middleware/auth.middleware.js';
import {
  createGoalController, deleteGoalController, managerReviewController, performanceOverviewController,
  selfReviewController, updateGoalController,
} from './performance.controller.js';

export const performanceRouter = Router();
performanceRouter.use(authenticate);
performanceRouter.get('/', performanceOverviewController);
performanceRouter.post('/goals', requireSameOrigin, createGoalController);
performanceRouter.patch('/goals/:goalId', requireSameOrigin, updateGoalController);
performanceRouter.delete('/goals/:goalId', requireSameOrigin, deleteGoalController);
performanceRouter.post('/reviews/self', requireSameOrigin, selfReviewController);
performanceRouter.post('/reviews/:reviewId/manager', requireSameOrigin, managerReviewController);
