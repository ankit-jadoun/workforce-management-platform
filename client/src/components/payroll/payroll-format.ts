import type { SalaryComponent } from '@/services/payroll-api';

export function formatMoney(value: number, currency: string) {
  try { return new Intl.NumberFormat('en-IN', { style: 'currency', currency, maximumFractionDigits: 2 }).format(value); }
  catch { return `${currency} ${value.toFixed(2)}`; }
}

export function formatPayrollMonth(month: string) {
  return new Date(`${month}-01T00:00:00.000Z`).toLocaleDateString('en', { month: 'long', year: 'numeric', timeZone: 'UTC' });
}

export function componentAmount(component: SalaryComponent, basicSalary: number) {
  return component.method === 'fixed' ? component.amount : basicSalary * component.amount / 100;
}
