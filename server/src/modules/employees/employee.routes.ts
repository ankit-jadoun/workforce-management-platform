import { Router } from 'express';
import { authenticate, authorize, requireSameOrigin } from '../../middleware/auth.middleware.js';
import {
  archiveEmployeeController, createEmployeeController, deleteEmployeeDocumentController, downloadEmployeeDocumentController,
  employeeDetailController, employeeDocumentsController, employeePhotoController, employeeStatusController,
  employeeManagerOptionsController, exportEmployeesController, listEmployeesController, myEmployeeController, restoreEmployeeController,
  updateEmployeeController, uploadEmployeeDocumentController, uploadEmployeePhotoController,
} from './employee.controller.js';
import { uploadEmployeeDocument, uploadEmployeePhoto } from './employee.upload.js';

export const employeeRouter = Router();
employeeRouter.use(authenticate);
employeeRouter.get('/export.csv', authorize('super_admin', 'hr_manager'), exportEmployeesController);
employeeRouter.get('/me', myEmployeeController);
employeeRouter.get('/manager-options', authorize('super_admin', 'hr_manager'), employeeManagerOptionsController);
employeeRouter.get('/', listEmployeesController);
employeeRouter.post('/', authorize('super_admin', 'hr_manager'), requireSameOrigin, createEmployeeController);
employeeRouter.post('/:employeeId/documents', authorize('super_admin', 'hr_manager', 'team_manager', 'employee'), requireSameOrigin, uploadEmployeeDocument, uploadEmployeeDocumentController);
employeeRouter.get('/:employeeId/documents', employeeDocumentsController);
employeeRouter.get('/:employeeId/documents/:documentId', downloadEmployeeDocumentController);
employeeRouter.delete('/:employeeId/documents/:documentId', requireSameOrigin, deleteEmployeeDocumentController);
employeeRouter.post('/:employeeId/photo', authorize('super_admin', 'hr_manager'), requireSameOrigin, uploadEmployeePhoto, uploadEmployeePhotoController);
employeeRouter.get('/:employeeId/photo', employeePhotoController);
employeeRouter.patch('/:employeeId/status', authorize('super_admin', 'hr_manager'), requireSameOrigin, employeeStatusController);
employeeRouter.patch('/:employeeId/restore', authorize('super_admin', 'hr_manager'), requireSameOrigin, restoreEmployeeController);
employeeRouter.delete('/:employeeId', authorize('super_admin', 'hr_manager'), requireSameOrigin, archiveEmployeeController);
employeeRouter.get('/:employeeId', employeeDetailController);
employeeRouter.patch('/:employeeId', authorize('super_admin', 'hr_manager'), requireSameOrigin, updateEmployeeController);
