import { buildEmployeeFilter, type EmployeeListQuery } from './employee.query.js';
import { Employee } from './employee.model.js';
import type { AuthContext } from '../auth/auth.types.js';
import { assertCanManageEmployees } from './employee.access.js';
import { AppError } from '../../utils/app-error.js';

const safeCell = (value: unknown) => {
  let cell = String(value ?? '');
  if (/^[=+@\-\t\r]/.test(cell)) cell = `'${cell}`;
  return `"${cell.replace(/"/g, '""')}"`;
};

export async function exportEmployeesCsv(actor: AuthContext, query: EmployeeListQuery): Promise<string> {
  assertCanManageEmployees(actor);
  const filter = await buildEmployeeFilter(actor, query);
  const total = await Employee.countDocuments(filter);
  if (total > 10_000) throw new AppError(413, 'EXPORT_TOO_LARGE', 'Narrow the filters to export up to 10,000 records at a time.');
  const employees = await Employee.find(filter).sort({ fullName: 1 }).limit(10_000).lean();
  const managerIds = employees.map((item) => item.reportingManagerId).filter(Boolean);
  const managers = await Employee.find({ _id: { $in: managerIds } }).select('fullName').lean();
  const names = new Map(managers.map((manager) => [String(manager._id), manager.fullName]));
  const columns = [
    'Employee ID', 'Full name', 'Email', 'Phone', 'Department', 'Designation', 'Reporting manager',
    'Joining date', 'Employment type', 'Employment status', 'Work location', 'Salary', 'Currency',
  ];
  const rows = employees.map((item) => [
    item.employeeId, item.fullName, item.email, item.phone, item.department, item.designation,
    item.reportingManagerId ? names.get(String(item.reportingManagerId)) : '',
    item.joiningDate?.toISOString().slice(0, 10), item.employmentType, item.employmentStatus,
    item.workLocation, item.salaryAmount, item.salaryCurrency,
  ]);
  return [columns, ...rows].map((row) => row.map(safeCell).join(',')).join('\r\n');
}
