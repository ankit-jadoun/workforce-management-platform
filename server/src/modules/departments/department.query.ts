import { Types } from 'mongoose';
import { AppError } from '../../utils/app-error.js';
import { Employee } from '../employees/employee.model.js';
import { Designation } from './designation.model.js';
import { Department } from './department.model.js';

export async function listDepartments() {
  const [departments, employeeStats, designationStats] = await Promise.all([
    Department.find({ isDeleted: false }).sort({ name: 1 }).lean(),
    Employee.aggregate([
      { $match: { isDeleted: false, departmentId: { $ne: null } } },
      { $group: {
        _id: '$departmentId', total: { $sum: 1 },
        active: { $sum: { $cond: [{ $eq: ['$employmentStatus', 'active'] }, 1, 0] } },
        onLeave: { $sum: { $cond: [{ $eq: ['$employmentStatus', 'on_leave'] }, 1, 0] } },
      } },
    ]),
    Designation.aggregate([{ $match: { isDeleted: false } }, { $group: { _id: '$departmentId', total: { $sum: 1 } } }]),
  ]);
  const people = new Map(employeeStats.map((item) => [String(item._id), item]));
  const titles = new Map(designationStats.map((item) => [String(item._id), item.total]));
  return departments.map((department) => {
    const stats = people.get(String(department._id));
    return {
      id: String(department._id), name: department.name, description: department.description,
      headEmployeeId: department.headEmployeeId ? String(department.headEmployeeId) : null,
      isActive: department.isActive, designationCount: titles.get(String(department._id)) ?? 0,
      employeeCount: stats?.total ?? 0, activeCount: stats?.active ?? 0, onLeaveCount: stats?.onLeave ?? 0,
    };
  });
}

export async function getDepartmentDetails(id: string) {
  if (!Types.ObjectId.isValid(id)) throw new AppError(404, 'DEPARTMENT_NOT_FOUND', 'Department not found.');
  const department = await Department.findOne({ _id: id, isDeleted: false }).lean();
  if (!department) throw new AppError(404, 'DEPARTMENT_NOT_FOUND', 'Department not found.');
  const [designations, employees, unassignedEmployees, employeeCount, activeCount, onLeaveCount] = await Promise.all([
    Designation.find({ departmentId: id, isDeleted: false }).sort({ name: 1 }).lean(),
    Employee.find({ departmentId: id, isDeleted: false }).select('employeeId fullName email designationId designation employmentStatus joiningDate')
      .sort({ fullName: 1 }).limit(500).lean(),
    Employee.find({ departmentId: null, isDeleted: false }).select('employeeId fullName email department designation')
      .sort({ fullName: 1 }).limit(500).lean(),
    Employee.countDocuments({ departmentId: id, isDeleted: false }),
    Employee.countDocuments({ departmentId: id, isDeleted: false, employmentStatus: 'active' }),
    Employee.countDocuments({ departmentId: id, isDeleted: false, employmentStatus: 'on_leave' }),
  ]);
  return {
    department: {
      id: String(department._id), name: department.name, description: department.description,
      headEmployeeId: department.headEmployeeId ? String(department.headEmployeeId) : null,
    },
    stats: { employeeCount, activeCount, onLeaveCount, designationCount: designations.length },
    designations: designations.map((item) => ({ id: String(item._id), name: item.name, description: item.description })),
    employees: employees.map((item) => ({
      id: String(item._id), employeeId: item.employeeId, fullName: item.fullName, email: item.email,
      designationId: item.designationId ? String(item.designationId) : null,
      designation: item.designation ?? '', employmentStatus: item.employmentStatus,
      joiningDate: item.joiningDate.toISOString(),
    })),
    unassignedEmployees: unassignedEmployees.map((item) => ({
      id: String(item._id), employeeId: item.employeeId, fullName: item.fullName,
      email: item.email, department: item.department ?? '', designation: item.designation ?? '',
    })),
  };
}
