import { Types } from 'mongoose';
import { AppError } from '../../utils/app-error.js';
import type { AuthContext } from '../auth/auth.types.js';
import { Employee } from '../employees/employee.model.js';
import { ensureLeaveBalance } from './leave.balance.service.js';
import { LeaveRequest } from './leave.model.js';
import { leaveScope } from './leave.access.js';

async function employeeMap(ids: unknown[]) {
  const employees = await Employee.find({ _id: { $in: ids } }).select('employeeId fullName department').lean();
  return new Map(employees.map((employee) => [String(employee._id), employee]));
}

export async function listLeaveRequests(actor: AuthContext) {
  const scope = await leaveScope(actor);
  const self = await Employee.findOne({ userId: actor.userId, isDeleted: false }).select('_id').lean();
  const filter = scope ? { employeeId: { $in: scope } } : {};
  const requests = await LeaveRequest.find(filter).sort({ createdAt: -1 }).limit(500).lean();
  const employees = await employeeMap(requests.map((request) => request.employeeId));
  return requests.map((request) => ({
    id: String(request._id), employeeId: String(request.employeeId),
    employeeName: employees.get(String(request.employeeId))?.fullName ?? 'Former employee',
    employeeCode: employees.get(String(request.employeeId))?.employeeId ?? '', leaveType: request.leaveType,
    isOwn: Boolean(self && String(self._id) === String(request.employeeId)),
    startDate: request.startDate, endDate: request.endDate, calendarDays: request.calendarDays,
    reason: request.reason, status: request.status, reviewNote: request.reviewNote,
    createdAt: request.createdAt.toISOString(),
  }));
}

async function balanceEmployees(actor: AuthContext) {
  if (['super_admin', 'hr_manager'].includes(actor.role)) {
    return Employee.find({ isDeleted: false }).select('_id employeeId fullName department').sort({ fullName: 1 }).limit(500).lean();
  }
  const scope = await leaveScope(actor);
  if (!scope?.length) return [];
  return Employee.find({ _id: { $in: scope }, isDeleted: false }).select('_id employeeId fullName department').sort({ fullName: 1 }).lean();
}

export async function listLeaveBalances(actor: AuthContext, year: number) {
  const employees = await balanceEmployees(actor);
  if (!employees.length) return [];
  const self = await Employee.findOne({ userId: actor.userId, isDeleted: false }).select('_id').lean();
  const records = await Promise.all(employees.map((employee) => ensureLeaveBalance(employee._id, year, actor.userId)));
  return employees.map((employee, index) => {
    const balance = records[index];
    const types = ['casual', 'sick', 'earned', 'unpaid'] as const;
    const leaveTypes = Object.fromEntries(types.map((type) => [type, {
      entitledDays: Number(balance?.entitledDays?.[type] ?? 0), usedDays: Number(balance?.usedDays?.[type] ?? 0),
    }]));
    return { employeeId: String(employee._id), employeeCode: employee.employeeId, employeeName: employee.fullName,
      isOwn: Boolean(self && String(self._id) === String(employee._id)),
      department: employee.department ?? '', year, leaveTypes };
  });
}

export async function leaveCalendar(actor: AuthContext, month: string) {
  const first = `${month}-01`;
  const next = new Date(`${first}T00:00:00.000Z`);
  next.setUTCMonth(next.getUTCMonth() + 1);
  const last = new Date(next.valueOf() - 86_400_000).toISOString().slice(0, 10);
  const scope = await leaveScope(actor);
  const filter: Record<string, unknown> = { status: 'approved', startDate: { $lte: last }, endDate: { $gte: first } };
  if (scope) filter.employeeId = { $in: scope.map((id) => new Types.ObjectId(id)) };
  const requests = await LeaveRequest.find(filter).sort({ startDate: 1 }).limit(500).lean();
  const employees = await employeeMap(requests.map((request) => request.employeeId));
  return requests.map((request) => ({
    id: String(request._id), employeeName: employees.get(String(request.employeeId))?.fullName ?? 'Former employee',
    leaveType: request.leaveType, startDate: request.startDate, endDate: request.endDate,
  }));
}

export async function assertEmployeeExists(employeeId: string) {
  if (!Types.ObjectId.isValid(employeeId)) throw new AppError(404, 'EMPLOYEE_NOT_FOUND', 'Employee not found.');
  const employee = await Employee.findOne({ _id: employeeId, isDeleted: false });
  if (!employee) throw new AppError(404, 'EMPLOYEE_NOT_FOUND', 'Employee not found.');
  return employee;
}

export async function findRequest(id: string) {
  if (!Types.ObjectId.isValid(id)) throw new AppError(404, 'LEAVE_REQUEST_NOT_FOUND', 'Leave request not found.');
  const request = await LeaveRequest.findById(id);
  if (!request) throw new AppError(404, 'LEAVE_REQUEST_NOT_FOUND', 'Leave request not found.');
  return request;
}
