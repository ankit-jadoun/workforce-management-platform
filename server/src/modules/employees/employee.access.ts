import { Types } from 'mongoose';
import type { AuthContext } from '../auth/auth.types.js';
import { Employee } from './employee.model.js';
import { AppError } from '../../utils/app-error.js';

export const canManageEmployees = (actor: AuthContext) => actor.role === 'super_admin' || actor.role === 'hr_manager';

export function assertCanManageEmployees(actor: AuthContext): void {
  if (!canManageEmployees(actor)) {
    throw new AppError(403, 'FORBIDDEN', 'Only HR Managers and Super Admins can manage employee records.');
  }
}

export async function assertCanViewEmployee(
  actor: AuthContext, employee: { _id: Types.ObjectId; userId?: Types.ObjectId | null; reportingManagerId?: Types.ObjectId | null },
): Promise<boolean> {
  if (canManageEmployees(actor)) return false;
  if (employee.userId && String(employee.userId) === actor.userId) return true;
  if (actor.role === 'team_manager') {
    const own = await Employee.findOne({ userId: actor.userId, isDeleted: false }).select('_id').lean();
    if (own && employee.reportingManagerId && String(employee.reportingManagerId) === String(own._id)) return false;
  }
  throw new AppError(404, 'EMPLOYEE_NOT_FOUND', 'Employee record not found.');
}

export async function assertDocumentsVisible(
  actor: AuthContext, employee: { _id: Types.ObjectId; userId?: Types.ObjectId | null },
): Promise<void> {
  if (canManageEmployees(actor) || (employee.userId && String(employee.userId) === actor.userId)) return;
  throw new AppError(404, 'EMPLOYEE_NOT_FOUND', 'Employee record not found.');
}
