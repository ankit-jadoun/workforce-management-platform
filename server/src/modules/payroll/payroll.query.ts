import { Types } from 'mongoose';
import { AppError } from '../../utils/app-error.js';
import type { AuthContext } from '../auth/auth.types.js';
import { Employee } from '../employees/employee.model.js';
import { currentPayrollEmployee, assertPayrollAdmin, assertPayslipAccess } from './payroll.access.js';
import { calculateSalary } from './payroll.calculations.js';
import { PayrollRun } from './payroll-run.model.js';
import { SalaryStructure } from './salary-structure.model.js';

type PayrollSnapshot = {
  employeeId: unknown; employeeCode: string; employeeName: string; department: string; effectiveFrom: string;
  basicSalary: number; currency: string; components: { name: string; kind: 'earning' | 'deduction'; amount: number }[];
  grossSalary: number; deductions: number; netSalary: number;
};

function actorName(value: any) {
  return value && typeof value === 'object' && 'fullName' in value ? String(value.fullName) : '';
}

function presentStructure(structure: any) {
  if (!structure) return null;
  return {
    effectiveFrom: structure.effectiveFrom, basicSalary: structure.basicSalary,
    currency: structure.currency, components: structure.components, updatedByName: actorName(structure.updatedBy),
    history: (structure.history ?? []).map((revision: any) => ({
      effectiveFrom: revision.effectiveFrom, basicSalary: revision.basicSalary,
      currency: revision.currency, components: revision.components,
      changedAt: revision.changedAt.toISOString(), changedByName: actorName(revision.changedBy),
    })),
  };
}

export async function payrollStructureDirectory(actor: AuthContext) {
  assertPayrollAdmin(actor);
  const employees = await Employee.find({ isDeleted: false, employmentStatus: { $in: ['active', 'probation', 'on_leave'] } })
    .select('employeeId fullName department designation joiningDate salaryAmount salaryCurrency')
    .sort({ fullName: 1 }).limit(2000).lean();
  const structures = await SalaryStructure.find({ employeeId: { $in: employees.map((employee) => employee._id) } })
    .populate('updatedBy', 'fullName').populate('history.changedBy', 'fullName').lean();
  const byEmployee = new Map(structures.map((structure) => [String(structure.employeeId), structure]));
  return employees.map((employee) => ({
    employeeId: String(employee._id), employeeCode: employee.employeeId, employeeName: employee.fullName,
    department: employee.department ?? '', designation: employee.designation ?? '',
    joiningDate: employee.joiningDate.toISOString().slice(0, 10),
    legacySalary: employee.salaryAmount ?? null, legacyCurrency: employee.salaryCurrency ?? 'INR',
    structure: presentStructure(byEmployee.get(String(employee._id))),
  }));
}

function totalsByCurrency(items: { currency: string; grossSalary: number; deductions: number; netSalary: number }[]) {
  const totals = items.reduce<Record<string, { gross: number; deductions: number; net: number }>>((result, item) => {
    result[item.currency] ??= { gross: 0, deductions: 0, net: 0 };
    result[item.currency].gross += item.grossSalary;
    result[item.currency].deductions += item.deductions;
    result[item.currency].net += item.netSalary;
    return result;
  }, {});
  return Object.fromEntries(Object.entries(totals).map(([currency, amount]) => [currency, {
    gross: Math.round(amount.gross * 100) / 100, deductions: Math.round(amount.deductions * 100) / 100,
    net: Math.round(amount.net * 100) / 100,
  }]));
}

export async function payrollRunHistory(actor: AuthContext) {
  assertPayrollAdmin(actor);
  const runs = await PayrollRun.find().populate('generatedBy', 'fullName').sort({ month: -1 }).limit(24).lean();
  return runs.map((run) => ({
    id: String(run._id), month: run.month, generatedAt: run.generatedAt.toISOString(), generatedByName: actorName(run.generatedBy),
    employeeCount: run.items.length, skippedEmployeeCount: run.skippedEmployeeCount,
    totals: totalsByCurrency(run.items),
  }));
}

export async function getPayrollRun(actor: AuthContext, id: string) {
  assertPayrollAdmin(actor);
  if (!Types.ObjectId.isValid(id)) throw new AppError(404, 'PAYROLL_RUN_NOT_FOUND', 'Payroll run not found.');
  const run = await PayrollRun.findById(id).populate('generatedBy', 'fullName').lean();
  if (!run) throw new AppError(404, 'PAYROLL_RUN_NOT_FOUND', 'Payroll run not found.');
  return { id: String(run._id), month: run.month, generatedAt: run.generatedAt.toISOString(), generatedByName: actorName(run.generatedBy),
    skippedEmployeeCount: run.skippedEmployeeCount, items: run.items };
}

export async function myPayrollHistory(actor: AuthContext) {
  const employee = await currentPayrollEmployee(actor);
  const [structure, runs] = await Promise.all([
    SalaryStructure.findOne({ employeeId: employee._id }).populate('updatedBy', 'fullName').populate('history.changedBy', 'fullName').lean(),
    PayrollRun.find({ 'items.employeeId': employee._id }).sort({ month: -1 }).limit(36).lean(),
  ]);
  const history = runs.map((run) => {
    const item = (run.items as unknown as PayrollSnapshot[]).find((candidate) => String(candidate.employeeId) === String(employee._id));
    return item ? { runId: String(run._id), month: run.month, ...item } : null;
  }).filter(Boolean);
  const current = structure ? { ...presentStructure(structure), ...calculateSalary(structure.basicSalary, structure.components) } : null;
  return { employeeId: String(employee._id), employeeName: employee.fullName, employeeCode: employee.employeeId,
    currentSalary: current, history };
}

export async function payslipRecord(actor: AuthContext, runId: string, employeeId: string) {
  await assertPayslipAccess(actor, employeeId);
  if (!Types.ObjectId.isValid(runId)) throw new AppError(404, 'PAYSLIP_NOT_FOUND', 'Payslip not found.');
  const run = await PayrollRun.findById(runId).lean();
  const item = run && (run.items as unknown as PayrollSnapshot[]).find((candidate) => String(candidate.employeeId) === employeeId);
  if (!run || !item) throw new AppError(404, 'PAYSLIP_NOT_FOUND', 'Payslip not found.');
  const employeeCode = item.employeeCode.replace(/[^a-zA-Z0-9_-]/g, '');
  return { month: run.month, item, fileName: `payslip-${run.month}-${employeeCode}.pdf` };
}
