import { Router } from 'express';
import { authenticate, authorize, requireSameOrigin } from '../../middleware/auth.middleware.js';
import {
  checkInController, checkOutController, createCorrectionController, listAttendanceController,
  listCorrectionsController, markAbsencesController, monthlyAttendanceController, myAttendanceController,
  reviewCorrectionController,
} from './attendance.controller.js';

export const attendanceRouter = Router();
attendanceRouter.use(authenticate);
attendanceRouter.get('/mine', myAttendanceController);
attendanceRouter.get('/monthly', monthlyAttendanceController);
attendanceRouter.get('/corrections', listCorrectionsController);
attendanceRouter.get('/', listAttendanceController);
attendanceRouter.post('/check-in', requireSameOrigin, checkInController);
attendanceRouter.post('/check-out', requireSameOrigin, checkOutController);
attendanceRouter.post('/corrections', requireSameOrigin, createCorrectionController);
attendanceRouter.patch('/corrections/:requestId', authorize('super_admin', 'hr_manager'), requireSameOrigin, reviewCorrectionController);
attendanceRouter.post('/absences', authorize('super_admin', 'hr_manager'), requireSameOrigin, markAbsencesController);
