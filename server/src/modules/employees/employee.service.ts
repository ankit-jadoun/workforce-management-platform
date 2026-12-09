import { Types } from 'mongoose';
import { AppError } from '../../utils/app-error.js';
import type { AuthContext } from '../auth/auth.types.js';
import { User } from '../auth/user.model.js';
import { setAccountStatus } from '../auth/account.service.js';
import { recordActivity } from '../activity/activity.service.js';
import { assertCanManageEmployees } from './employee.access.js';
import { Employee } from './employee.model.js';
import { nextEmployeeId } from './employee.sequence.js';
import { getEmployee } from './employee.query.js';
import { Department } from '../departments/department.model.js';

type EmployeeInput = Record<string, string | number | Date | undefined> & { email: string; fullName: string };
type EmployeeChanges = Record<string, string | number | Date | undefined>;

async function managerReference(value: string | undefined, currentId?: string) {
  if (!value) return undefined;
  if (!Types.ObjectId.isValid(value) || value === currentId) {
    throw new AppError(400, 'MANAGER_INVALID', 'Choose a valid reporting manager.');
  }
  const manager = await Employee.findOne({ _id: value, isDeleted: false }).select('_id').lean();
  if (!manager) throw new AppError(400, 'MANAGER_INVALID', 'Choose an active employee as reporting manager.');
  return manager._id;
}

async function matchingAccount(email: string) {
  const account = await User.findOne({ email }).select('role isActive +invitationDepartmentId').lean();
  if (account && ['super_admin', 'hr_manager'].includes(account.role)) {
    throw new AppError(409, 'ADMIN_EMAIL', 'This email is already used by an administrator account.');
  }
  return account;
}

function activityActor(actor: AuthContext) {
  return { id: actor.userId, fullName: actor.fullName, role: actor.role };
}

function activitySubject(id: Types.ObjectId | undefined, name: string) {
  return { id: id ? String(id) : undefined, fullName: name, role: 'employee' as const };
}

function crossesAccountActivationBoundary(previous: string, next: string) {
  const wasEnabled = !['inactive', 'terminated'].includes(previous);
  const willBeEnabled = !['inactive', 'terminated'].includes(next);
  return wasEnabled !== willBeEnabled;
}

async function synchronizeAccount(actor: AuthContext, employee: InstanceType<typeof Employee>) {
  if (!employee.userId) return;
  const account = await User.findById(employee.userId).select('role isActive +passwordHash');
  if (!account) return;
  const shouldBeActive = !['inactive', 'terminated'].includes(employee.employmentStatus);
  if (shouldBeActive && !account.isActive && !account.passwordHash) {
    throw new AppError(400, 'INVITATION_PENDING', 'The linked account must accept its invitation before activation.');
  }
  if (account.isActive !== shouldBeActive) {
    await setAccountStatus(activityActor(actor), String(account._id), shouldBeActive);
  }
}

async function validateEmploymentActivation(employee: InstanceType<typeof Employee>) {
  if (!employee.userId || ['inactive', 'terminated'].includes(employee.employmentStatus)) return;
  const account = await User.findById(employee.userId).select('+passwordHash').lean();
  if (account && !account.passwordHash) {
    throw new AppError(400, 'INVITATION_PENDING', 'The linked account must accept its invitation before activation.');
  }
}

export async function createEmployee(actor: AuthContext, input: EmployeeInput) {
  assertCanManageEmployees(actor);
  const account = await matchingAccount(input.email);
  const invitedDepartment = account?.invitationDepartmentId
    ? await Department.findOne({ _id: account.invitationDepartmentId, isActive: true, isDeleted: false }).lean()
    : null;
  const managerId = await managerReference(typeof input.reportingManagerId === 'string' ? input.reportingManagerId : undefined);
  const employee = await Employee.create({
    ...input,
    ...(invitedDepartment ? { departmentId: invitedDepartment._id, department: invitedDepartment.name } : {}),
    employeeId: await nextEmployeeId(),
    userId: account?._id,
    reportingManagerId: managerId,
    createdBy: actor.userId,
    updatedBy: actor.userId,
  });
  if (invitedDepartment && account) {
    await User.updateOne({ _id: account._id }, { $unset: { invitationDepartmentId: 1 } });
  }
  const linkedUserId = account?._id ? String(account._id) : undefined;
  await recordActivity('employee_created', activityActor(actor), activitySubject(linkedUserId ? new Types.ObjectId(linkedUserId) : undefined, employee.fullName));
  return (await getEmployee(String(employee._id), actor))?.employee;
}

export async function updateEmployee(actor: AuthContext, employeeId: string, input: EmployeeChanges) {
  assertCanManageEmployees(actor);
  if (!Types.ObjectId.isValid(employeeId)) throw new AppError(404, 'EMPLOYEE_NOT_FOUND', 'Employee record not found.');
  const employee = await Employee.findOne({ _id: employeeId, isDeleted: false });
  if (!employee) throw new AppError(404, 'EMPLOYEE_NOT_FOUND', 'Employee record not found.');

  const nextEmail = typeof input.email === 'string' ? input.email : undefined;
  if (nextEmail && employee.userId && nextEmail !== employee.email) {
    throw new AppError(400, 'EMAIL_LINKED', 'Email cannot change while this profile is linked to a workspace account.');
  }
  const account = nextEmail && !employee.userId ? await matchingAccount(nextEmail) : null;
  if (employee.departmentId && (
    (Object.hasOwn(input, 'department') && input.department !== employee.department)
    || (Object.hasOwn(input, 'designation') && input.designation !== employee.designation)
  )) {
    throw new AppError(409, 'DEPARTMENT_ASSIGNMENT_MANAGED', 'Update this employee’s department or designation from the Departments workspace.');
  }
  const updates: Record<string, unknown> = { ...input, updatedBy: actor.userId };
  if (Object.hasOwn(input, 'reportingManagerId')) {
    updates.reportingManagerId = await managerReference(
      typeof input.reportingManagerId === 'string' ? input.reportingManagerId : undefined, employeeId,
    );
  }
  const statusChanged = Object.hasOwn(input, 'employmentStatus')
    && typeof input.employmentStatus === 'string'
    && crossesAccountActivationBoundary(employee.employmentStatus, input.employmentStatus);
  if (account?._id && !employee.userId) updates.userId = account._id;
  employee.set(updates);
  if (statusChanged) await validateEmploymentActivation(employee);
  await employee.save();
  if (statusChanged) await synchronizeAccount(actor, employee);
  const linkedId = employee.userId ? new Types.ObjectId(String(employee.userId)) : undefined;
  await recordActivity('employee_updated', activityActor(actor), activitySubject(linkedId, employee.fullName));
  return (await getEmployee(employeeId, actor))?.employee;
}

export async function setEmployeeEmploymentStatus(actor: AuthContext, employeeId: string, status: string) {
  assertCanManageEmployees(actor);
  if (!Types.ObjectId.isValid(employeeId)) throw new AppError(404, 'EMPLOYEE_NOT_FOUND', 'Employee record not found.');
  const employee = await Employee.findOne({ _id: employeeId, isDeleted: false });
  if (!employee) throw new AppError(404, 'EMPLOYEE_NOT_FOUND', 'Employee record not found.');
  const previousStatus = employee.employmentStatus;
  employee.employmentStatus = status as typeof employee.employmentStatus;
  employee.updatedBy = new Types.ObjectId(actor.userId);
  const statusChanged = crossesAccountActivationBoundary(previousStatus, status);
  if (statusChanged) await validateEmploymentActivation(employee);
  await employee.save();
  if (statusChanged) await synchronizeAccount(actor, employee);
  if (previousStatus !== status) {
    const subjectId = employee.userId ? new Types.ObjectId(String(employee.userId)) : undefined;
    await recordActivity('employee_status_changed', activityActor(actor), activitySubject(subjectId, employee.fullName));
  }
  return (await getEmployee(employeeId, actor))?.employee;
}

export async function archiveEmployee(actor: AuthContext, employeeId: string) {
  assertCanManageEmployees(actor);
  if (!Types.ObjectId.isValid(employeeId)) throw new AppError(404, 'EMPLOYEE_NOT_FOUND', 'Employee record not found.');
  const employee = await Employee.findOne({ _id: employeeId, isDeleted: false });
  if (!employee) throw new AppError(404, 'EMPLOYEE_NOT_FOUND', 'Employee record not found.');
  const subjectId = employee.userId ? new Types.ObjectId(String(employee.userId)) : undefined;
  if (employee.userId) {
    const user = await User.findById(employee.userId).select('isActive');
    if (user?.isActive) await setAccountStatus(activityActor(actor), String(user._id), false);
  }
  employee.isDeleted = true;
  employee.deletedAt = new Date();
  employee.employmentStatus = 'inactive';
  employee.updatedBy = new Types.ObjectId(actor.userId);
  await employee.save();
  await Department.updateOne({ headEmployeeId: employee._id }, { $set: { headEmployeeId: null, updatedBy: actor.userId } });
  await recordActivity('employee_archived', activityActor(actor), activitySubject(subjectId, employee.fullName));
  return { id: String(employee._id), archived: true };
}

export async function restoreEmployee(actor: AuthContext, employeeId: string) {
  assertCanManageEmployees(actor);
  if (!Types.ObjectId.isValid(employeeId)) throw new AppError(404, 'EMPLOYEE_NOT_FOUND', 'Employee record not found.');
  const employee = await Employee.findOne({ _id: employeeId, isDeleted: true });
  if (!employee) throw new AppError(404, 'EMPLOYEE_NOT_FOUND', 'Archived employee not found.');
  employee.isDeleted = false;
  employee.deletedAt = null;
  employee.updatedBy = new Types.ObjectId(actor.userId);
  await employee.save();
  return (await getEmployee(employeeId, actor))?.employee;
}

export async function linkEmployeeAccount(userId: string, email: string, role: string): Promise<void> {
  if (!['employee', 'team_manager'].includes(role)) return;
  const employee = await Employee.findOne({ email, userId: { $exists: false }, isDeleted: false });
  if (!employee) return;

  const account = await User.findById(userId).select('+invitationDepartmentId').lean();
  const department = account?.invitationDepartmentId
    ? await Department.findOne({ _id: account.invitationDepartmentId, isActive: true, isDeleted: false }).select('_id name').lean()
    : null;
  if (department && (!employee.departmentId || String(employee.departmentId) === String(department._id))) {
    employee.departmentId = department._id;
    employee.department = department.name;
  }
  employee.userId = new Types.ObjectId(userId);
  employee.updatedBy = new Types.ObjectId(userId);
  await employee.save();
  if (department) await User.updateOne({ _id: userId }, { $unset: { invitationDepartmentId: 1 } });
}
