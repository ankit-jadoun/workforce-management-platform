import { Types } from 'mongoose';
import type { AuthContext } from '../auth/auth.types.js';
import { User } from '../auth/user.model.js';
import { Employee } from './employee.model.js';
import { assertCanManageEmployees, assertCanViewEmployee, canManageEmployees } from './employee.access.js';
import { presentEmployee, type EmployeeSource } from './employee.presenter.js';
import type { z } from 'zod';
import { employeeListSchema } from './employee.schemas.js';

export type EmployeeListQuery = z.infer<typeof employeeListSchema>;

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export async function buildEmployeeFilter(actor: AuthContext, query: EmployeeListQuery) {
  if (query.includeArchived) assertCanManageEmployees(actor);
  const filter: Record<string, unknown> = query.includeArchived ? {} : { isDeleted: false };

  if (actor.role === 'employee') filter.userId = actor.userId;
  if (actor.role === 'team_manager') {
    const own = await Employee.findOne({ userId: actor.userId, isDeleted: false }).select('_id').lean();
    filter.reportingManagerId = own?._id ?? new Types.ObjectId();
  }
  if (query.search) {
    const pattern = new RegExp(escapeRegex(query.search), 'i');
    filter.$or = [{ fullName: pattern }, { email: pattern }, { employeeId: pattern }];
  }
  if (query.department) filter.department = new RegExp(`^${escapeRegex(query.department)}$`, 'i');
  if (query.designation) filter.designation = new RegExp(`^${escapeRegex(query.designation)}$`, 'i');
  if (query.workLocation) filter.workLocation = new RegExp(`^${escapeRegex(query.workLocation)}$`, 'i');
  if (query.employmentType) filter.employmentType = query.employmentType;
  if (query.employmentStatus) filter.employmentStatus = query.employmentStatus;
  return filter;
}

async function accountStatuses(records: EmployeeSource[]) {
  const ids = records.map((item) => item.userId).filter((id): id is Types.ObjectId => Boolean(id));
  const accounts = await User.find({ _id: { $in: ids } }).select('isActive invitationStatus +passwordHash').lean();
  const statusById = new Map(accounts.map((account) => [String(account._id), account.isActive ? 'active'
    : account.invitationStatus === 'pending' || (!account.passwordHash && !account.invitationStatus) ? 'pending' : 'inactive'] as const));
  return records.map((item) => statusById.get(String(item.userId)) ?? 'not_linked');
}

export async function listEmployees(actor: AuthContext, query: EmployeeListQuery) {
  const filter = await buildEmployeeFilter(actor, query);
  const [records, total] = await Promise.all([
    Employee.find(filter).select('+profilePhotoKey').sort({ [query.sortBy]: query.sortOrder === 'asc' ? 1 : -1 })
      .skip((query.page - 1) * query.pageSize).limit(query.pageSize).lean(),
    Employee.countDocuments(filter),
  ]);
  const statuses = await accountStatuses(records as EmployeeSource[]);
  return {
    employees: (records as EmployeeSource[]).map((item, index) => presentEmployee(item, actor, statuses[index])),
    pagination: { page: query.page, pageSize: query.pageSize, total, totalPages: Math.ceil(total / query.pageSize) },
  };
}

export async function getEmployee(employeeId: string, actor: AuthContext, archived = false) {
  if (!Types.ObjectId.isValid(employeeId)) return null;
  const employee = await Employee.findById(employeeId).select('+profilePhotoKey').lean() as EmployeeSource | null;
  if (!employee || (employee.isDeleted && (!archived || !canManageEmployees(actor)))) return null;
  const isSelf = await assertCanViewEmployee(actor, employee);
  const account = employee.userId ? await User.findById(employee.userId).select('isActive invitationStatus +passwordHash').lean() : null;
  const status = !account ? 'not_linked' : account.isActive ? 'active'
    : account.invitationStatus === 'pending' || (!account.passwordHash && !account.invitationStatus) ? 'pending' : 'inactive';
  return { employee: presentEmployee(employee, actor, status), isSelf };
}

export async function getMyEmployee(actor: AuthContext) {
  const employee = await Employee.findOne({ userId: actor.userId, isDeleted: false })
    .select('+profilePhotoKey').lean() as EmployeeSource | null;
  if (!employee) return null;
  const account = await User.findById(actor.userId).select('isActive invitationStatus +passwordHash').lean();
  const status = !account ? 'not_linked' : account.isActive ? 'active'
    : account.invitationStatus === 'pending' || (!account.passwordHash && !account.invitationStatus) ? 'pending' : 'inactive';
  return presentEmployee(employee, actor, status);
}

export async function employeeManagerOptions(actor: AuthContext) {
  assertCanManageEmployees(actor);
  const accounts = await User.find({ role: 'team_manager', isActive: true }).select('_id').lean();
  const managers = await Employee.find({
    userId: { $in: accounts.map((item) => item._id) }, isDeleted: false,
    employmentStatus: { $nin: ['inactive', 'terminated'] },
  }).select('employeeId fullName designation').sort({ fullName: 1 }).limit(500).lean();
  return managers.map((item) => ({
    id: String(item._id), employeeId: item.employeeId, fullName: item.fullName, designation: item.designation ?? '',
  }));
}
