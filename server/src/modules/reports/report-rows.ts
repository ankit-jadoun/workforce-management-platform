import type { ReportData } from './reports.types.js';

export type ReportRow = { area: string; dimension: string; metric: string; value: string | number };

export function reportRows(data: ReportData): ReportRow[] {
  return [
    ...Object.entries(data.summary).map(([metric, value]) => ({ area: 'Summary', dimension: 'Workforce', metric, value })),
    ...data.payrollTotals.map((item) => ({ area: 'Payroll', dimension: item.currency, metric: 'Net total', value: item.net })),
    ...data.departments.map((item) => ({ area: 'People', dimension: item.name, metric: 'Headcount', value: item.headcount })),
    ...data.employmentStatuses.map((item) => ({ area: 'People', dimension: item.name, metric: 'Employees', value: item.count })),
    ...data.attendance.flatMap((item) => [
      { area: 'Attendance', dimension: item.month, metric: 'Records', value: item.records },
      { area: 'Attendance', dimension: item.month, metric: 'Late records', value: item.late },
      { area: 'Attendance', dimension: item.month, metric: 'Absent', value: item.absent },
      { area: 'Attendance', dimension: item.month, metric: 'Average minutes', value: item.averageMinutes },
    ]),
    ...data.hiring.map((item) => ({ area: 'Hiring', dimension: item.month, metric: 'New employees', value: item.hires })),
    ...data.payroll.flatMap((item) => [
      { area: 'Payroll', dimension: `${item.month} (${item.currency})`, metric: 'Gross', value: item.gross },
      { area: 'Payroll', dimension: `${item.month} (${item.currency})`, metric: 'Deductions', value: item.deductions },
      { area: 'Payroll', dimension: `${item.month} (${item.currency})`, metric: 'Net', value: item.net },
    ]),
    ...data.leaveTypes.map((item) => ({ area: 'Leave', dimension: item.name, metric: 'Approved days', value: item.approvedDays })),
    ...data.recruitment.map((item) => ({ area: 'Recruitment', dimension: item.stage, metric: 'Applications', value: item.applications })),
  ];
}
