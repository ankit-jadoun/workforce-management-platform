import type { Types } from 'mongoose';
import type { AuthContext } from '../auth/auth.types.js';

export type EmployeeSource = {
  _id: Types.ObjectId;
  employeeId: string;
  userId?: Types.ObjectId | null;
  fullName: string;
  email: string;
  phone?: string;
  dateOfBirth?: Date;
  gender?: string;
  address?: string;
  emergencyContactName?: string;
  emergencyContactRelationship?: string;
  emergencyContactPhone?: string;
  department?: string;
  designation?: string;
  departmentId?: Types.ObjectId | null;
  designationId?: Types.ObjectId | null;
  reportingManagerId?: Types.ObjectId | null;
  joiningDate: Date;
  employmentType: string;
  workLocation?: string;
  employmentStatus: string;
  salaryAmount?: number;
  salaryCurrency?: string;
  profilePhotoKey?: string;
  isDeleted: boolean;
  deletedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
};

export type EmployeeAccountStatus = 'not_linked' | 'pending' | 'active' | 'inactive';

export function presentEmployee(
  employee: EmployeeSource, actor: AuthContext, accountStatus: EmployeeAccountStatus,
) {
  const isAdmin = actor.role === 'super_admin' || actor.role === 'hr_manager';
  const isSelf = employee.userId && String(employee.userId) === actor.userId;
  const view = {
    id: String(employee._id), employeeId: employee.employeeId,
    fullName: employee.fullName, email: employee.email, phone: employee.phone ?? '',
    department: employee.department ?? '', designation: employee.designation ?? '',
    reportingManagerId: employee.reportingManagerId ? String(employee.reportingManagerId) : null,
    departmentId: employee.departmentId ? String(employee.departmentId) : null,
    designationId: employee.designationId ? String(employee.designationId) : null,
    joiningDate: employee.joiningDate.toISOString(), employmentType: employee.employmentType,
    workLocation: employee.workLocation ?? '', employmentStatus: employee.employmentStatus,
    accountStatus, profilePhotoUrl: employee.profilePhotoKey ? `/employees/${employee._id}/photo` : null,
    isArchived: employee.isDeleted, createdAt: employee.createdAt.toISOString(), updatedAt: employee.updatedAt.toISOString(),
  };
  if (!isAdmin && !isSelf) return view;
  return {
    ...view,
    dateOfBirth: employee.dateOfBirth?.toISOString().slice(0, 10) ?? '',
    gender: employee.gender ?? '', address: employee.address ?? '',
    emergencyContactName: employee.emergencyContactName ?? '',
    emergencyContactRelationship: employee.emergencyContactRelationship ?? '',
    emergencyContactPhone: employee.emergencyContactPhone ?? '',
    salaryAmount: employee.salaryAmount ?? null, salaryCurrency: employee.salaryCurrency ?? 'INR',
  };
}

