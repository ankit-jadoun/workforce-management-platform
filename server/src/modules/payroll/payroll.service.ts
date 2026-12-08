import { Types } from 'mongoose';
import { AppError } from '../../utils/app-error.js';
import { dateKeyAt } from '../attendance/attendance.time.js';
import type { AuthContext } from '../auth/auth.types.js';
import { Employee } from '../employees/employee.model.js';
import { assertPayrollAdmin } from './payroll.access.js';
import { calculateSalary } from './payroll.calculations.js';
import { payrollMonthSchema, salaryStructureSchema } from './payroll.schemas.js';
import { PayrollRun } from './payroll-run.model.js';
import { SalaryStructure } from './salary-structure.model.js';
import { getPayrollRun } from './payroll.query.js';

type StructureInput = ReturnType<typeof salaryStructureSchema.parse>;

async function payrollEmployee(id: string) {
  if (!Types.ObjectId.isValid(id)) throw new AppError(404, 'EMPLOYEE_NOT_FOUND', 'Employee not found.');
  const employee = await Employee.findOne({ _id: id, isDeleted: false, employmentStatus: { $in: ['active', 'probation', 'on_leave'] } });
  if (!employee) throw new AppError(404, 'EMPLOYEE_NOT_FOUND', 'Active employee not found.');
  return employee;
}

export async function saveSalaryStructure(actor: AuthContext, employeeId: string, input: StructureInput) {
  assertPayrollAdmin(actor);
  const employee = await payrollEmployee(employeeId);
  let structure = await SalaryStructure.findOne({ employeeId: employee._id });
  if (!structure) {
    structure = new SalaryStructure({ ...input, employeeId: employee._id, createdBy: actor.userId, updatedBy: actor.userId });
  } else {
    if (input.effectiveFrom <= structure.effectiveFrom) {
      throw new AppError(409, 'EFFECTIVE_DATE_NOT_LATER', 'A new salary structure must start after the current effective date.');
    }
    structure.history.push({ effectiveFrom: structure.effectiveFrom, basicSalary: structure.basicSalary,
      currency: structure.currency, components: structure.components, changedBy: structure.updatedBy, changedAt: structure.updatedAt });
    if (structure.history.length > 100) structure.history.splice(0, structure.history.length - 100);
    structure.set({ ...input, updatedBy: actor.userId });
  }
  try { await structure.save(); }
  catch (error) {
    if ((error as { code?: number }).code === 11000) throw new AppError(409, 'SALARY_STRUCTURE_EXISTS', 'A salary structure was saved at the same time. Refresh and try again.');
    if ((error as { name?: string }).name === 'VersionError') throw new AppError(409, 'SALARY_STRUCTURE_CHANGED', 'This salary structure changed in another session. Refresh and try again.');
    throw error;
  }
  return { employeeId: String(employee._id), effectiveFrom: structure.effectiveFrom, basicSalary: structure.basicSalary,
    currency: structure.currency, components: structure.components };
}

function monthEnd(month: string) {
  const date = new Date(`${month}-01T00:00:00.000Z`);
  date.setUTCMonth(date.getUTCMonth() + 1, 0);
  return date.toISOString().slice(0, 10);
}

function applicableStructure(current: any, month: string) {
  const cutoff = monthEnd(month);
  const candidates = [...(current.history ?? []), current].filter((version: any) => version.effectiveFrom <= cutoff);
  return candidates.sort((left: any, right: any) => right.effectiveFrom.localeCompare(left.effectiveFrom))[0];
}

export async function generatePayroll(actor: AuthContext, monthInput: string) {
  assertPayrollAdmin(actor);
  const month = payrollMonthSchema.parse(monthInput);
  if (month > dateKeyAt(new Date()).slice(0, 7)) throw new AppError(400, 'PAYROLL_MONTH_IN_FUTURE', 'Payroll cannot be generated for a future month.');
  const activeEmployees = await Employee.find({ isDeleted: false, employmentStatus: { $in: ['active', 'probation', 'on_leave'] }, joiningDate: { $lte: new Date(`${monthEnd(month)}T23:59:59.999Z`) } })
    .select('employeeId fullName department joiningDate').limit(5000).lean();
  const structures = await SalaryStructure.find({ employeeId: { $in: activeEmployees.map((employee) => employee._id) } }).lean();
  const structureMap = new Map(structures.map((structure) => [String(structure.employeeId), structure]));
  const items = [];
  for (const employee of activeEmployees) {
    const current = structureMap.get(String(employee._id));
    const structure = current && applicableStructure(current, month);
    if (!structure) continue;
    const salary = calculateSalary(structure.basicSalary, structure.components);
    if (salary.netSalary < 0) throw new AppError(409, 'NEGATIVE_NET_PAY', `Payroll components make net pay negative for ${employee.employeeId}.`);
    items.push({ employeeId: employee._id, employeeCode: employee.employeeId, employeeName: employee.fullName,
      department: employee.department ?? '', effectiveFrom: structure.effectiveFrom, basicSalary: structure.basicSalary,
      currency: structure.currency, components: salary.components,
      grossSalary: salary.grossSalary, deductions: salary.deductions, netSalary: salary.netSalary });
  }
  if (!items.length) throw new AppError(409, 'PAYROLL_NO_STRUCTURES', 'No eligible employees have a salary structure effective for this month.');
  try {
    const run = await PayrollRun.create({ month, generatedBy: actor.userId, items,
      skippedEmployeeCount: activeEmployees.length - items.length });
    return await getPayrollRun(actor, String(run._id));
  } catch (error) {
    if ((error as { code?: number }).code === 11000) throw new AppError(409, 'PAYROLL_MONTH_EXISTS', 'Payroll has already been generated for this month.');
    throw error;
  }
}
