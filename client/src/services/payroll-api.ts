import { apiBaseUrl, authRequest, refreshSession, AuthApiError } from './auth-api';

export type SalaryComponent = { name: string; kind: 'earning' | 'deduction'; method: 'fixed' | 'percent_basic'; amount: number };
export type SalaryStructure = {
  effectiveFrom: string; basicSalary: number; currency: string; components: SalaryComponent[];
  updatedByName?: string; history: { effectiveFrom: string; basicSalary: number; currency: string; changedAt: string; changedByName?: string }[];
};
export type PayrollEmployee = {
  employeeId: string; employeeCode: string; employeeName: string; department: string; designation: string;
  joiningDate: string; legacySalary: number | null; legacyCurrency: string; structure: SalaryStructure | null;
};
export type PayrollItem = {
  employeeId: string; employeeCode: string; employeeName: string; department: string; effectiveFrom: string;
  basicSalary: number; currency: string; components: (SalaryComponent & { rate: number; amount: number })[];
  grossSalary: number; deductions: number; netSalary: number;
};
export type PayrollRun = { id: string; month: string; generatedAt: string; generatedByName: string; skippedEmployeeCount: number; items: PayrollItem[] };
export type PayrollRunSummary = {
  id: string; month: string; generatedAt: string; generatedByName: string; employeeCount: number; skippedEmployeeCount: number;
  totals: Record<string, { gross: number; deductions: number; net: number }>;
};
export type MyPayroll = { employeeId: string; employeeName: string; employeeCode: string;
  currentSalary: (SalaryStructure & { grossSalary: number; deductions: number; netSalary: number }) | null;
  history: (PayrollItem & { runId: string; month: string })[] };

export const getPayrollStructures = () => authRequest<{ employees: PayrollEmployee[] }>('/payroll/structures', { method: 'GET' });
export const savePayrollStructure = (employeeId: string, input: {
  effectiveFrom: string; basicSalary: number; currency: string; components: SalaryComponent[];
}) => authRequest<SalaryStructure>(`/payroll/structures/${employeeId}`, { method: 'PUT', body: input });
export const generatePayroll = (month: string) => authRequest<PayrollRun>('/payroll/runs', { method: 'POST', body: { month } });
export const getPayrollRuns = () => authRequest<{ runs: PayrollRunSummary[] }>('/payroll/runs', { method: 'GET' });
export const getPayrollRun = (id: string) => authRequest<PayrollRun>(`/payroll/runs/${id}`, { method: 'GET' });
export const getMyPayroll = () => authRequest<MyPayroll>('/payroll/mine', { method: 'GET' });

export async function downloadPayslip(runId: string, employeeId: string, fileName: string) {
  const url = `${apiBaseUrl}/payroll/runs/${runId}/payslips/${employeeId}`;
  let response = await fetch(url, { credentials: 'include' });
  if (response.status === 401) {
    try { await refreshSession(); response = await fetch(url, { credentials: 'include' }); }
    catch { throw new AuthApiError('Sign in again to download this payslip.', 'AUTH_REQUIRED'); }
  }
  if (!response.ok) {
    const payload = await response.json().catch(() => null) as { error?: { message?: string; code?: string } } | null;
    throw new AuthApiError(payload?.error?.message ?? 'Could not download this payslip.', payload?.error?.code);
  }
  const blobUrl = URL.createObjectURL(await response.blob());
  const link = document.createElement('a');
  link.href = blobUrl; link.download = fileName; link.click();
  window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
}
