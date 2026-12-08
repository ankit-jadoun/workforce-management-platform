import { Router } from 'express';
import { authenticate, authorize, requireSameOrigin } from '../../middleware/auth.middleware.js';
import {
  cancelLeaveRequestController, createLeaveRequestController, leaveCalendarController,
  listLeaveBalancesController, listLeaveRequestsController, reviewLeaveRequestController,
  updateLeaveBalanceController,
} from './leave.controller.js';

export const leaveRouter = Router();
leaveRouter.use(authenticate);
leaveRouter.get('/calendar', leaveCalendarController);
leaveRouter.get('/balances', listLeaveBalancesController);
leaveRouter.put('/balances/:employeeId', authorize('super_admin', 'hr_manager', 'team_manager'), requireSameOrigin, updateLeaveBalanceController);
leaveRouter.get('/', listLeaveRequestsController);
leaveRouter.post('/', requireSameOrigin, createLeaveRequestController);
leaveRouter.delete('/:requestId', requireSameOrigin, cancelLeaveRequestController);
leaveRouter.patch('/:requestId', authorize('super_admin', 'hr_manager', 'team_manager'), requireSameOrigin, reviewLeaveRequestController);
