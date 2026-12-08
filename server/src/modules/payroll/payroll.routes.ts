import { Router } from 'express';
import { authenticate, authorize, requireSameOrigin } from '../../middleware/auth.middleware.js';
import {
  generatePayrollController, myPayrollController, payrollRunController,
  payrollRunHistoryController, payrollStructureDirectoryController, payslipController,
  saveSalaryStructureController,
} from './payroll.controller.js';

export const payrollRouter = Router();
payrollRouter.use(authenticate);
payrollRouter.get('/mine', myPayrollController);
payrollRouter.get('/runs/:runId/payslips/:employeeId', payslipController);
payrollRouter.get('/runs/:runId', authorize('super_admin', 'hr_manager'), payrollRunController);
payrollRouter.get('/runs', authorize('super_admin', 'hr_manager'), payrollRunHistoryController);
payrollRouter.post('/runs', authorize('super_admin', 'hr_manager'), requireSameOrigin, generatePayrollController);
payrollRouter.get('/structures', authorize('super_admin', 'hr_manager'), payrollStructureDirectoryController);
payrollRouter.put('/structures/:employeeId', authorize('super_admin', 'hr_manager'), requireSameOrigin, saveSalaryStructureController);
