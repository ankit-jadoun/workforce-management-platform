import { AppError } from '../../utils/app-error.js';
import type { AuthContext } from '../auth/auth.types.js';
import { Employee } from '../employees/employee.model.js';

export async function currentLeaveEmployee(actor: AuthContext) {
  const employee = await Employee.findOne({ userId: actor.userId, isDeleted: false });
  if (!employee) throw new AppError(404, 'EMPLOYEE_NOT_LINKED', 'Your account does not have an employee profile yet.');
  if (['inactive', 'terminated'].includes(employee.employmentStatus)) {
    throw new AppError(403, 'EMPLOYMENT_INACTIVE', 'Leave requests are unavailable for this employment status.');
  }
  return employee;
}

export async function leaveScope(actor: AuthContext): Promise<string[] | null> {
  if (['super_admin', 'hr_manager'].includes(actor.role)) return null;
  const self = await Employee.findOne({ userId: actor.userId, isDeleted: false }).select('_id').lean();
  if (!self) return [];
  if (actor.role === 'employee') return [String(self._id)];
  const reports = await Employee.find({ reportingManagerId: self._id, isDeleted: false }).select('_id').lean();
  return [String(self._id), ...reports.map((item) => String(item._id))];
}

export async function assertCanManageLeave(actor: AuthContext, employeeId: string) {
  if (['super_admin', 'hr_manager'].includes(actor.role)) return;
  if (actor.role !== 'team_manager') throw new AppError(403, 'FORBIDDEN', 'You cannot review this leave request.');
  const manager = await Employee.findOne({ userId: actor.userId, isDeleted: false }).select('_id').lean();
  const report = manager && await Employee.exists({ _id: employeeId, reportingManagerId: manager._id, isDeleted: false });
  if (!report) throw new AppError(404, 'LEAVE_REQUEST_NOT_FOUND', 'Leave request not found in your team.');
}

export async function assertCanReviewLeave(actor: AuthContext, employeeId: string) {
  const self = await Employee.findOne({ userId: actor.userId, isDeleted: false }).select('_id').lean();
  if (self && String(self._id) === employeeId) {
    throw new AppError(403, 'SELF_REVIEW_NOT_ALLOWED', 'You cannot review your own leave request.');
  }
  await assertCanManageLeave(actor, employeeId);
}
