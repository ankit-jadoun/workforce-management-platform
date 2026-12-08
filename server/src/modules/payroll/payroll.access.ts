import { Types } from 'mongoose';
import { AppError } from '../../utils/app-error.js';
import type { AuthContext } from '../auth/auth.types.js';
import { Employee } from '../employees/employee.model.js';

export function assertPayrollAdmin(actor: AuthContext) {
  if (!['super_admin', 'hr_manager'].includes(actor.role)) {
    throw new AppError(403, 'PAYROLL_ADMIN_REQUIRED', 'Only HR Managers and Super Admins can view company payroll.');
  }
}

export async function currentPayrollEmployee(actor: AuthContext) {
  const employee = await Employee.findOne({ userId: actor.userId, isDeleted: false });
  if (!employee) throw new AppError(404, 'EMPLOYEE_NOT_LINKED', 'Your account does not have an employee profile yet.');
  return employee;
}

export async function assertPayslipAccess(actor: AuthContext, employeeId: string) {
  if (['super_admin', 'hr_manager'].includes(actor.role)) return;
  if (!Types.ObjectId.isValid(employeeId)) throw new AppError(404, 'PAYSLIP_NOT_FOUND', 'Payslip not found.');
  const employee = await Employee.findOne({ _id: employeeId, userId: actor.userId, isDeleted: false }).select('_id').lean();
  if (!employee) throw new AppError(404, 'PAYSLIP_NOT_FOUND', 'Payslip not found.');
}
