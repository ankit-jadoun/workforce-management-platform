import type { AuthContext } from '../auth/auth.types.js';
import { Employee } from '../employees/employee.model.js';
import { Attendance } from './attendance.model.js';
import { AttendanceCorrection } from './correction.model.js';
import { dateKeyAt } from './attendance.time.js';
import { AppError } from '../../utils/app-error.js';
import { env } from '../../config/env.js';

export async function currentEmployee(actor: AuthContext) {
  const employee = await Employee.findOne({ userId: actor.userId, isDeleted: false });
  if (!employee) throw new AppError(404, 'EMPLOYEE_NOT_LINKED', 'Your account does not have an employee profile yet.');
  if (['inactive', 'terminated'].includes(employee.employmentStatus)) {
    throw new AppError(403, 'EMPLOYMENT_INACTIVE', 'Attendance is unavailable for this employment status.');
  }
  return employee;
}

export async function visibleEmployeeIds(actor: AuthContext): Promise<string[] | null> {
  if (['super_admin', 'hr_manager'].includes(actor.role)) return null;
  const self = await Employee.findOne({ userId: actor.userId, isDeleted: false }).select('_id role').lean();
  if (!self) return [];
  if (actor.role === 'employee') return [String(self._id)];
  const reports = await Employee.find({ reportingManagerId: self._id, isDeleted: false }).select('_id').lean();
  return [String(self._id), ...reports.map((item) => String(item._id))];
}

async function employeeMap(ids: unknown[]) {
  const employees = await Employee.find({ _id: { $in: ids } }).select('employeeId fullName department designation').lean();
  return new Map(employees.map((item) => [String(item._id), item]));
}

export async function listAttendance(actor: AuthContext, options: { date?: string; month?: string; mine?: boolean }) {
  const today = dateKeyAt(new Date());
  const scope = options.mine ? [String((await currentEmployee(actor))._id)] : await visibleEmployeeIds(actor);
  const filter: Record<string, unknown> = {};
  if (options.month) filter.dateKey = { $regex: `^${options.month}` };
  else filter.dateKey = options.date ?? today;
  if (scope) filter.employeeId = { $in: scope };
  const records = await Attendance.find(filter).sort({ dateKey: -1, checkInAt: -1 }).limit(500).lean();
  const employees = await employeeMap(records.map((item) => item.employeeId));
  const attendance = records.map((item) => {
    const employee = employees.get(String(item.employeeId));
    return {
      id: String(item._id), employeeId: String(item.employeeId), employeeCode: employee?.employeeId ?? '',
      employeeName: employee?.fullName ?? 'Former employee', department: employee?.department ?? '',
      designation: employee?.designation ?? '', date: item.dateKey, checkInAt: item.checkInAt?.toISOString() ?? null,
      checkOutAt: item.checkOutAt?.toISOString() ?? null, workedMinutes: item.workedMinutes,
      lateMinutes: item.lateMinutes, earlyLeaveMinutes: item.earlyLeaveMinutes, status: item.status,
    };
  });
  const summary = attendance.reduce((result, item) => {
    if (item.status === 'present') result.present += 1;
    else if (item.status === 'late') result.late += 1;
    else if (item.status === 'half_day') result.half_day += 1;
    else if (item.status === 'absent') result.absent += 1;
    return result;
  }, { present: 0, late: 0, half_day: 0, absent: 0 });
  return {
    attendance, summary, date: options.date ?? today, today, month: options.month ?? null,
    settings: { timeZone: env.ATTENDANCE_TIMEZONE, shiftStart: env.ATTENDANCE_SHIFT_START,
      shiftEnd: env.ATTENDANCE_SHIFT_END, graceMinutes: env.ATTENDANCE_GRACE_MINUTES,
      halfDayMinutes: env.ATTENDANCE_HALF_DAY_MINUTES },
  };
}

export async function monthlyAttendanceReport(actor: AuthContext, month: string) {
  const scope = await visibleEmployeeIds(actor);
  const match: Record<string, unknown> = { dateKey: { $regex: `^${month}` } };
  if (scope) match.employeeId = { $in: scope };
  const rows = await Attendance.aggregate([
    { $match: match },
    { $group: {
      _id: '$employeeId', days: { $sum: 1 }, workedMinutes: { $sum: '$workedMinutes' },
      present: { $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] } },
      late: { $sum: { $cond: [{ $eq: ['$status', 'late'] }, 1, 0] } },
      halfDay: { $sum: { $cond: [{ $eq: ['$status', 'half_day'] }, 1, 0] } },
      absent: { $sum: { $cond: [{ $eq: ['$status', 'absent'] }, 1, 0] } },
    } }, { $sort: { days: -1 } },
  ]);
  const employees = await employeeMap(rows.map((item) => item._id));
  return rows.map((item) => {
    const employee = employees.get(String(item._id));
    return { employeeId: String(item._id), employeeCode: employee?.employeeId ?? '', fullName: employee?.fullName ?? 'Former employee',
      department: employee?.department ?? '', days: item.days, workedMinutes: item.workedMinutes,
      present: item.present, late: item.late, halfDay: item.halfDay, absent: item.absent };
  });
}

export async function listCorrectionRequests(actor: AuthContext) {
  const scope = await visibleEmployeeIds(actor);
  const filter: Record<string, unknown> = scope ? { employeeId: { $in: scope } } : { status: 'pending' };
  const requests = await AttendanceCorrection.find(filter).sort({ createdAt: -1 }).limit(300).lean();
  const employees = await employeeMap(requests.map((item) => item.employeeId));
  return requests.map((item) => ({ id: String(item._id), employeeId: String(item.employeeId),
    employeeName: employees.get(String(item.employeeId))?.fullName ?? 'Former employee', date: item.dateKey,
    checkInAt: item.requestedCheckInAt?.toISOString() ?? null, checkOutAt: item.requestedCheckOutAt?.toISOString() ?? null,
    reason: item.reason, status: item.status, reviewNote: item.reviewNote, createdAt: item.createdAt.toISOString() }));
}
