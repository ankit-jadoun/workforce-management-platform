import { Router } from 'express';
import { authenticate, authorize, requireSameOrigin } from '../../middleware/auth.middleware.js';
import {
  archiveDepartmentController, archiveDesignationController, assignEmployeeController,
  createDepartmentController, createDesignationController, departmentDetailController,
  listDepartmentsController, updateDepartmentController, updateDesignationController,
  unassignEmployeeController,
} from './department.controller.js';

export const departmentRouter = Router();
departmentRouter.use(authenticate, authorize('super_admin', 'hr_manager'));
departmentRouter.get('/', listDepartmentsController);
departmentRouter.post('/', requireSameOrigin, createDepartmentController);
departmentRouter.get('/:departmentId', departmentDetailController);
departmentRouter.patch('/:departmentId', requireSameOrigin, updateDepartmentController);
departmentRouter.delete('/:departmentId', requireSameOrigin, archiveDepartmentController);
departmentRouter.post('/:departmentId/designations', requireSameOrigin, createDesignationController);
departmentRouter.patch('/:departmentId/designations/:designationId', requireSameOrigin, updateDesignationController);
departmentRouter.delete('/:departmentId/designations/:designationId', requireSameOrigin, archiveDesignationController);
departmentRouter.post('/:departmentId/assignments', requireSameOrigin, assignEmployeeController);
departmentRouter.delete('/:departmentId/assignments/:employeeId', requireSameOrigin, unassignEmployeeController);
