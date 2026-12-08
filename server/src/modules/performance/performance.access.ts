import { Types } from 'mongoose';
import type { AuthContext } from '../auth/auth.types.js';
import { AppError } from '../../utils/app-error.js';
import { Employee } from '../employees/employee.model.js';

export const isPerformanceAdmin = (actor: AuthContext) => ['super_admin', 'hr_manager'].includes(actor.role);

export async function performanceEmployeeScope(actor: AuthContext) {
  if (isPerformanceAdmin(actor)) return Employee.find({ isDeleted: false }).select('_id fullName employeeId reportingManagerId userId').sort({ fullName: 1 }).lean();
  const own = await Employee.findOne({ userId: actor.userId, isDeleted: false }).select('_id fullName employeeId reportingManagerId userId').lean();
  if (!own) return [];
  if (actor.role === 'employee') return [own];
  const reports = await Employee.find({ reportingManagerId: own._id, isDeleted: false }).select('_id fullName employeeId reportingManagerId userId').sort({ fullName: 1 }).lean();
  return [own, ...reports];
}

export async function assertCanEditPerformance(actor: AuthContext, employeeId: string) {
  if (!Types.ObjectId.isValid(employeeId)) throw new AppError(404, 'EMPLOYEE_NOT_FOUND', 'Employee record not found.');
  if (isPerformanceAdmin(actor)) {
    if (await Employee.exists({ _id: employeeId, isDeleted: false })) return;
    throw new AppError(404, 'EMPLOYEE_NOT_FOUND', 'Employee record not found.');
  }
  const target = await Employee.findOne({ _id: employeeId, isDeleted: false }).select('userId reportingManagerId').lean();
  if (!target) throw new AppError(404, 'EMPLOYEE_NOT_FOUND', 'Employee record not found.');
  if (target.userId && String(target.userId) === actor.userId) return;
  if (actor.role === 'team_manager') {
    const own = await Employee.findOne({ userId: actor.userId, isDeleted: false }).select('_id').lean();
    if (own && target.reportingManagerId && String(target.reportingManagerId) === String(own._id)) return;
  }
  throw new AppError(404, 'EMPLOYEE_NOT_FOUND', 'Employee record not found.');
}

export async function assertCanReviewEmployee(actor: AuthContext, employeeId: string) {
  if (!Types.ObjectId.isValid(employeeId)) throw new AppError(404, 'REVIEW_NOT_FOUND', 'Review not found.');
  const target = await Employee.findOne({ _id: employeeId, isDeleted: false }).select('userId reportingManagerId').lean();
  if (!target) throw new AppError(404, 'REVIEW_NOT_FOUND', 'Review not found.');
  if (target.userId && String(target.userId) === actor.userId) {
    throw new AppError(403, 'SELF_REVIEW_NOT_ALLOWED', 'You cannot submit manager feedback for your own review.');
  }
  if (isPerformanceAdmin(actor)) return;
  if (actor.role === 'team_manager') {
    const own = await Employee.findOne({ userId: actor.userId, isDeleted: false }).select('_id').lean();
    if (own && target.reportingManagerId && String(target.reportingManagerId) === String(own._id)) return;
  }
  throw new AppError(404, 'REVIEW_NOT_FOUND', 'Review not found in your team.');
}
