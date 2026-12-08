import { authRequest } from './auth-api';

export type DepartmentSummary = {
  id: string; name: string; description: string; headEmployeeId: string | null; isActive: boolean;
  designationCount: number; employeeCount: number; activeCount: number; onLeaveCount: number;
};
export type DepartmentEmployee = {
  id: string; employeeId: string; fullName: string; email: string; designationId: string | null;
  designation: string; employmentStatus: string; joiningDate: string;
};
export type UnassignedEmployee = {
  id: string; employeeId: string; fullName: string; email: string; department: string; designation: string;
};
export type Designation = { id: string; name: string; description: string };
export type DepartmentDetails = {
  department: { id: string; name: string; description: string; headEmployeeId: string | null };
  stats: { employeeCount: number; activeCount: number; onLeaveCount: number; designationCount: number };
  designations: Designation[]; employees: DepartmentEmployee[]; unassignedEmployees: UnassignedEmployee[];
};

export const listDepartments = () => authRequest<{ departments: DepartmentSummary[] }>('/departments', { method: 'GET' });
export const getDepartment = (id: string) => authRequest<DepartmentDetails>(`/departments/${id}`, { method: 'GET' });
export const createDepartment = (values: Record<string, FormDataEntryValue>) =>
  authRequest<{ departments: DepartmentSummary[] }>('/departments', { method: 'POST', body: values });
export const updateDepartment = (id: string, values: Record<string, unknown>) =>
  authRequest<DepartmentDetails>(`/departments/${id}`, { method: 'PATCH', body: values });
export const archiveDepartment = (id: string) =>
  authRequest<{ id: string; archived: boolean }>(`/departments/${id}`, { method: 'DELETE' });
export const createDesignation = (id: string, values: Record<string, FormDataEntryValue>) =>
  authRequest<DepartmentDetails>(`/departments/${id}/designations`, { method: 'POST', body: values });
export const updateDesignation = (id: string, designationId: string, values: Record<string, unknown>) =>
  authRequest<DepartmentDetails>(`/departments/${id}/designations/${designationId}`, { method: 'PATCH', body: values });
export const archiveDesignation = (id: string, designationId: string) =>
  authRequest<{ id: string; archived: boolean }>(`/departments/${id}/designations/${designationId}`, { method: 'DELETE' });
export const assignDepartmentEmployee = (id: string, employeeId: string, designationId: string) =>
  authRequest<DepartmentDetails>(`/departments/${id}/assignments`, { method: 'POST', body: { employeeId, designationId: designationId || null } });
export const unassignDepartmentEmployee = (id: string, employeeId: string) =>
  authRequest<DepartmentDetails>(`/departments/${id}/assignments/${employeeId}`, { method: 'DELETE' });
