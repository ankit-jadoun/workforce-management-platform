import { Types } from 'mongoose';
import { AppError } from '../../utils/app-error.js';
import type { AuthContext } from '../auth/auth.types.js';
import { Employee } from '../employees/employee.model.js';
import { Department } from './department.model.js';
import { Designation } from './designation.model.js';
import { getDepartmentDetails, listDepartments } from './department.query.js';

const normalize = (name: string) => name.trim().replace(/\s+/g, ' ').toLocaleLowerCase();
const audit = (actor: AuthContext) => new Types.ObjectId(actor.userId);

async function activeDepartment(id: string) {
  if (!Types.ObjectId.isValid(id)) throw new AppError(404, 'DEPARTMENT_NOT_FOUND', 'Department not found.');
  const department = await Department.findOne({ _id: id, isDeleted: false });
  if (!department) throw new AppError(404, 'DEPARTMENT_NOT_FOUND', 'Department not found.');
  return department;
}

async function ensureUniqueDepartment(name: string, exceptId?: string) {
  const duplicate = await Department.findOne({ normalizedName: normalize(name), isDeleted: false, ...(exceptId ? { _id: { $ne: exceptId } } : {}) }).lean();
  if (duplicate) throw new AppError(409, 'DEPARTMENT_EXISTS', 'A department with that name already exists.');
}

export async function createDepartment(actor: AuthContext, input: { name: string; description?: string }) {
  await ensureUniqueDepartment(input.name);
  await Department.create({ ...input, normalizedName: normalize(input.name), createdBy: actor.userId, updatedBy: actor.userId });
  return listDepartments();
}

export async function updateDepartment(actor: AuthContext, id: string, input: { name?: string; description?: string; headEmployeeId?: string | null }) {
  const department = await activeDepartment(id);
  const renamed = Boolean(input.name && input.name !== department.name);
  if (input.name) {
    await ensureUniqueDepartment(input.name, id);
    department.name = input.name;
    department.normalizedName = normalize(input.name);
  }
  if (input.description !== undefined) department.description = input.description;
  if (input.headEmployeeId !== undefined) {
    if (input.headEmployeeId) {
      const head = await Employee.findOne({
        _id: input.headEmployeeId, departmentId: department._id, isDeleted: false,
        employmentStatus: { $nin: ['inactive', 'terminated'] },
      }).select('_id').lean();
      if (!head) throw new AppError(400, 'HEAD_NOT_ASSIGNED', 'Assign the department head to this department first.');
      department.headEmployeeId = head._id;
    } else department.headEmployeeId = null;
  }
  department.updatedBy = audit(actor);
  await department.save();
  if (renamed) await Employee.updateMany({ departmentId: department._id, isDeleted: false }, { $set: { department: department.name, updatedBy: audit(actor) } });
  return getDepartmentDetails(id);
}

export async function archiveDepartment(actor: AuthContext, id: string) {
  const department = await activeDepartment(id);
  const employeeCount = await Employee.countDocuments({ departmentId: department._id, isDeleted: false });
  if (employeeCount) throw new AppError(409, 'DEPARTMENT_HAS_EMPLOYEES', 'Reassign employees before archiving this department.');
  department.isDeleted = true;
  department.isActive = false;
  department.updatedBy = audit(actor);
  await department.save();
  await Designation.updateMany({ departmentId: department._id }, { $set: { isDeleted: true } });
  return { id, archived: true };
}

export async function createDesignation(actor: AuthContext, departmentId: string, input: { name: string; description?: string }) {
  const department = await activeDepartment(departmentId);
  const normalizedName = normalize(input.name);
  const duplicate = await Designation.findOne({ departmentId, normalizedName, isDeleted: false }).lean();
  if (duplicate) throw new AppError(409, 'DESIGNATION_EXISTS', 'That designation already exists in this department.');
  await Designation.create({ ...input, departmentId: department._id, normalizedName, createdBy: actor.userId, updatedBy: actor.userId });
  return getDepartmentDetails(departmentId);
}

export async function updateDesignation(actor: AuthContext, departmentId: string, designationId: string, input: { name?: string; description?: string }) {
  await activeDepartment(departmentId);
  if (!Types.ObjectId.isValid(designationId)) throw new AppError(404, 'DESIGNATION_NOT_FOUND', 'Designation not found.');
  const designation = await Designation.findOne({ _id: designationId, departmentId, isDeleted: false });
  if (!designation) throw new AppError(404, 'DESIGNATION_NOT_FOUND', 'Designation not found.');
  if (input.name) {
    const normalizedName = normalize(input.name);
    const duplicate = await Designation.findOne({ _id: { $ne: designation._id }, departmentId, normalizedName, isDeleted: false }).lean();
    if (duplicate) throw new AppError(409, 'DESIGNATION_EXISTS', 'That designation already exists in this department.');
    designation.name = input.name;
    designation.normalizedName = normalizedName;
    await Employee.updateMany({ designationId: designation._id, isDeleted: false }, { $set: { designation: input.name } });
  }
  if (input.description !== undefined) designation.description = input.description;
  designation.updatedBy = audit(actor);
  await designation.save();
  return getDepartmentDetails(departmentId);
}

export async function archiveDesignation(actor: AuthContext, departmentId: string, designationId: string) {
  if (!Types.ObjectId.isValid(designationId)) throw new AppError(404, 'DESIGNATION_NOT_FOUND', 'Designation not found.');
  const designation = await Designation.findOne({ _id: designationId, departmentId, isDeleted: false });
  if (!designation) throw new AppError(404, 'DESIGNATION_NOT_FOUND', 'Designation not found.');
  if (await Employee.countDocuments({ designationId, isDeleted: false })) {
    throw new AppError(409, 'DESIGNATION_ASSIGNED', 'Reassign employees before archiving this designation.');
  }
  designation.isDeleted = true;
  designation.updatedBy = audit(actor);
  await designation.save();
  return { id: designationId, archived: true };
}

export async function assignEmployee(actor: AuthContext, departmentId: string, input: { employeeId: string; designationId?: string | null }) {
  const department = await activeDepartment(departmentId);
  const employee = await Employee.findOne({ _id: input.employeeId, isDeleted: false });
  if (!employee) throw new AppError(404, 'EMPLOYEE_NOT_FOUND', 'Employee not found.');
  let title: InstanceType<typeof Designation> | null = null;
  if (input.designationId) {
    title = await Designation.findOne({ _id: input.designationId, departmentId, isDeleted: false });
    if (!title) throw new AppError(400, 'DESIGNATION_INVALID', 'Choose a designation from this department.');
  }
  employee.departmentId = department._id;
  employee.department = department.name;
  employee.designationId = title?._id;
  employee.designation = title?.name ?? '';
  employee.updatedBy = audit(actor);
  await employee.save();
  return getDepartmentDetails(departmentId);
}

export async function unassignEmployee(actor: AuthContext, departmentId: string, employeeId: string) {
  if (!Types.ObjectId.isValid(employeeId)) throw new AppError(404, 'EMPLOYEE_NOT_FOUND', 'Employee not found.');
  const department = await activeDepartment(departmentId);
  const employee = await Employee.findOne({ _id: employeeId, departmentId: department._id, isDeleted: false });
  if (!employee) throw new AppError(404, 'EMPLOYEE_NOT_FOUND', 'Employee is not assigned to this department.');
  employee.departmentId = undefined;
  employee.designationId = undefined;
  employee.department = '';
  employee.designation = '';
  employee.updatedBy = audit(actor);
  await employee.save();
  if (String(department.headEmployeeId) === employeeId) {
    department.headEmployeeId = null;
    await department.save();
  }
  return getDepartmentDetails(departmentId);
}
