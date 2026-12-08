import { Router } from 'express';
import { authenticate, authorize, requireSameOrigin } from '../../middleware/auth.middleware.js';
import {
  createApplicationController, createHiredEmployeeProfileController, createInterviewController, createJobController, recruitmentOverviewController,
  updateApplicationController, updateInterviewController, updateJobController,
} from './recruitment.controller.js';

export const recruitmentRouter = Router();
recruitmentRouter.use(authenticate, authorize('super_admin', 'hr_manager'));
recruitmentRouter.get('/', recruitmentOverviewController);
recruitmentRouter.post('/jobs', requireSameOrigin, createJobController);
recruitmentRouter.patch('/jobs/:jobId', requireSameOrigin, updateJobController);
recruitmentRouter.post('/applications', requireSameOrigin, createApplicationController);
recruitmentRouter.patch('/applications/:applicationId', requireSameOrigin, updateApplicationController);
recruitmentRouter.post('/applications/:applicationId/employee-profile', requireSameOrigin, createHiredEmployeeProfileController);
recruitmentRouter.post('/applications/:applicationId/interviews', requireSameOrigin, createInterviewController);
recruitmentRouter.patch('/interviews/:interviewId', requireSameOrigin, updateInterviewController);
