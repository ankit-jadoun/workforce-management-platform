import { authRequest } from './auth-api';
import { downloadPrivateFile } from './employee-api';

export type ReportBucket = { name: string; count: number };
export type ReportData = {
  generatedAt: string;
  period: { months: number; startMonth: string; endMonth: string; year: number };
  summary: { employees: number; activeEmployees: number; attendanceRecords: number; lateRecords: number; approvedLeaveDays: number };
  departments: Array<{ name: string; headcount: number }>;
  employmentStatuses: ReportBucket[];
  attendance: Array<{ month: string; records: number; attended: number; late: number; absent: number; averageMinutes: number }>;
  hiring: Array<{ month: string; hires: number }>;
  payrollTotals: Array<{ currency: string; net: number }>;
  payroll: Array<{ month: string; currency: string; employees: number; gross: number; deductions: number; net: number }>;
  leaveTypes: Array<{ name: string; approvedDays: number }>;
  recruitment: Array<{ stage: string; applications: number }>;
};

export const getReports = (months: number) => authRequest<ReportData>(`/reports?months=${months}`, { method: 'GET' });
export const exportReport = (format: 'csv' | 'xlsx' | 'pdf', months: number) => downloadPrivateFile(`/reports/export?format=${format}&months=${months}`);
