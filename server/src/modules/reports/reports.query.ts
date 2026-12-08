import { Employee } from '../employees/employee.model.js';
import { Attendance } from '../attendance/attendance.model.js';
import { LeaveRequest } from '../leaves/leave.model.js';
import { PayrollRun } from '../payroll/payroll-run.model.js';
import { Application } from '../recruitment/application.model.js';
import type { ReportData } from './reports.types.js';

const monthKey = (date: Date) => date.toISOString().slice(0, 7);
function monthKeys(start: Date, count: number) {
  return Array.from({ length: count }, (_, index) => monthKey(new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + index, 1))));
}

export async function getReportData(monthCount: number): Promise<ReportData> {
  const now = new Date();
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - monthCount + 1, 1));
  const startKey = `${monthKey(start)}-01`;
  const currentKey = monthKey(now);
  const yearStart = `${now.getUTCFullYear()}-01-01`;
  const today = now.toISOString().slice(0, 10);
  const months = monthKeys(start, monthCount);
  const [employees, departments, statuses, attendance, hires, payroll, leaveTypes, recruitment] = await Promise.all([
    Employee.aggregate([
      { $match: { isDeleted: false } },
      { $group: {
        _id: null, total: { $sum: 1 },
        active: { $sum: { $cond: { if: { $in: ['$employmentStatus', ['active', 'probation', 'on_leave']] }, then: 1, else: 0 } } },
      } },
    ]),
    Employee.aggregate([
      { $match: { isDeleted: false } },
      { $group: { _id: { $cond: [{ $eq: [{ $ifNull: ['$department', ''] }, ''] }, 'Unassigned', '$department'] }, headcount: { $sum: 1 } } },
      { $sort: { headcount: -1 } }, { $limit: 15 },
    ]),
    Employee.aggregate([
      { $match: { isDeleted: false } },
      { $group: { _id: '$employmentStatus', count: { $sum: 1 } } }, { $sort: { count: -1 } },
    ]),
    Attendance.aggregate([
      { $match: { dateKey: { $gte: startKey, $lte: today } } },
      { $group: {
        _id: { $substrBytes: ['$dateKey', 0, 7] },
        records: { $sum: 1 },
        attended: { $sum: { $cond: [{ $ne: ['$status', 'absent'] }, 1, 0] } },
        late: { $sum: { $cond: [{ $gt: ['$lateMinutes', 0] }, 1, 0] } },
        absent: { $sum: { $cond: [{ $eq: ['$status', 'absent'] }, 1, 0] } },
        minutes: { $avg: '$workedMinutes' },
      } },
    ]),
    Employee.aggregate([{ $match: { isDeleted: false, joiningDate: { $gte: start, $lte: now } } }, { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$joiningDate' } }, hires: { $sum: 1 } } }]),
    PayrollRun.aggregate([
      { $match: { month: { $gte: monthKey(start), $lte: currentKey } } }, { $unwind: '$items' },
      { $group: { _id: { month: '$month', currency: '$items.currency' }, employees: { $sum: 1 }, gross: { $sum: '$items.grossSalary' }, deductions: { $sum: '$items.deductions' }, net: { $sum: '$items.netSalary' } } },
      { $sort: { '_id.month': 1, '_id.currency': 1 } },
    ]),
    LeaveRequest.aggregate([{ $match: { status: 'approved', startDate: { $gte: yearStart, $lte: today } } }, { $group: { _id: '$leaveType', approvedDays: { $sum: '$calendarDays' } } }, { $sort: { approvedDays: -1 } }]),
    Application.aggregate([{ $group: { _id: '$status', applications: { $sum: 1 } } }, { $sort: { applications: -1 } }]),
  ]);
  const attendanceByMonth = new Map(attendance.map((item) => [item._id, item]));
  const hiringByMonth = new Map(hires.map((item) => [item._id, item.hires]));
  const payrollTotals = new Map<string, number>();
  payroll.forEach((item) => payrollTotals.set(item._id.currency, (payrollTotals.get(item._id.currency) ?? 0) + item.net));
  const employeeSummary = employees[0] ?? { total: 0, active: 0 };
  return {
    generatedAt: now.toISOString(), period: { months: monthCount, startMonth: monthKey(start), endMonth: currentKey, year: now.getUTCFullYear() },
    summary: {
      employees: employeeSummary.total, activeEmployees: employeeSummary.active,
      attendanceRecords: attendance.reduce((sum, item) => sum + item.records, 0),
      lateRecords: attendance.reduce((sum, item) => sum + item.late, 0),
      approvedLeaveDays: leaveTypes.reduce((sum, item) => sum + item.approvedDays, 0),
    },
    departments: departments.map((item) => ({ name: item._id, headcount: item.headcount })),
    employmentStatuses: statuses.map((item) => ({ name: item._id ?? 'unknown', count: item.count })),
    attendance: months.map((month) => { const item = attendanceByMonth.get(month); return { month, records: item?.records ?? 0, attended: item?.attended ?? 0, late: item?.late ?? 0, absent: item?.absent ?? 0, averageMinutes: Math.round(item?.minutes ?? 0) }; }),
    hiring: months.map((month) => ({ month, hires: hiringByMonth.get(month) ?? 0 })),
    payrollTotals: [...payrollTotals].sort(([left], [right]) => left.localeCompare(right)).map(([currency, net]) => ({ currency, net })),
    payroll: payroll.map((item) => ({ month: item._id.month, currency: item._id.currency, employees: item.employees, gross: item.gross, deductions: item.deductions, net: item.net })),
    leaveTypes: leaveTypes.map((item) => ({ name: item._id, approvedDays: item.approvedDays })),
    recruitment: recruitment.map((item) => ({ stage: item._id, applications: item.applications })),
  };
}
