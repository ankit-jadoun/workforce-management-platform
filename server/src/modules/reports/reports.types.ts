export type ReportData = {
  generatedAt: string;
  period: { months: number; startMonth: string; endMonth: string; year: number };
  summary: { employees: number; activeEmployees: number; attendanceRecords: number; lateRecords: number; approvedLeaveDays: number };
  departments: Array<{ name: string; headcount: number }>;
  employmentStatuses: Array<{ name: string; count: number }>;
  attendance: Array<{ month: string; records: number; attended: number; late: number; absent: number; averageMinutes: number }>;
  hiring: Array<{ month: string; hires: number }>;
  payrollTotals: Array<{ currency: string; net: number }>;
  payroll: Array<{ month: string; currency: string; employees: number; gross: number; deductions: number; net: number }>;
  leaveTypes: Array<{ name: string; approvedDays: number }>;
  recruitment: Array<{ stage: string; applications: number }>;
};
