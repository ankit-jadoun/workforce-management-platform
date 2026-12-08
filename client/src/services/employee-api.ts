import { apiBaseUrl, authRequest, AuthApiError, refreshSession, type AuthRole } from './auth-api';

export type EmploymentStatus = 'active' | 'inactive' | 'on_leave' | 'probation' | 'terminated';
export type EmploymentType = 'full_time' | 'part_time' | 'contract' | 'intern';

export type Employee = {
  id: string; employeeId: string; fullName: string; email: string; phone: string;
  department: string; designation: string; reportingManagerId: string | null;
  departmentId?: string | null; designationId?: string | null;
  joiningDate: string; employmentType: EmploymentType; workLocation: string;
  employmentStatus: EmploymentStatus; accountStatus: string; profilePhotoUrl: string | null;
  isArchived: boolean; createdAt: string; updatedAt: string;
  dateOfBirth?: string; gender?: string; address?: string;
  emergencyContactName?: string; emergencyContactRelationship?: string;
  emergencyContactPhone?: string; salaryAmount?: number | null; salaryCurrency?: string;
};

export type EmployeeFilters = {
  page?: number; pageSize?: number; search?: string; department?: string; designation?: string;
  workLocation?: string; employmentType?: string; employmentStatus?: string;
  sortBy?: string; sortOrder?: string; includeArchived?: boolean;
};

export type EmployeeList = { employees: Employee[]; pagination: { page: number; pageSize: number; total: number; totalPages: number } };
export const documentCategories = [
  { value: 'resume', label: 'Resume' }, { value: 'identity_aadhaar', label: 'Aadhaar' }, { value: 'tax_pan', label: 'PAN' },
  { value: 'offer_letter', label: 'Offer letter' }, { value: 'joining_letter', label: 'Joining letter' },
  { value: 'experience_letter', label: 'Experience letter' }, { value: 'employment_agreement', label: 'Employment agreement' },
  { value: 'salary_slip', label: 'Salary slip' }, { value: 'other', label: 'Other' },
] as const;
export type DocumentCategory = (typeof documentCategories)[number]['value'];
export type EmployeeDocument = { id: string; name: string; category: DocumentCategory; mimeType: string; size: number; uploadedAt: string; downloadUrl: string; canDelete: boolean };
export type DocumentRecord = EmployeeDocument & { employeeId: string; employeeName: string; employeeNumber: string };
export type DocumentFilters = { page?: number; pageSize?: number; category?: DocumentCategory; employeeId?: string };
export type ManagerOption = { id: string; employeeId: string; fullName: string; designation: string };

function queryString(filters: EmployeeFilters) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== '') params.set(key, String(value));
  });
  return params.toString();
}

export function getEmployees(filters: EmployeeFilters = {}) {
  const query = queryString(filters);
  return authRequest<EmployeeList>(`/employees${query ? `?${query}` : ''}`, { method: 'GET' });
}

export function getEmployee(id: string) {
  return authRequest<{ employee: Employee; isSelf: boolean }>(`/employees/${id}`, { method: 'GET' });
}

export function getMyEmployee() {
  return authRequest<{ employee: Employee }>('/employees/me', { method: 'GET' });
}

export function getDocuments(filters: DocumentFilters = {}) {
  const query = queryString(filters);
  return authRequest<{ documents: DocumentRecord[]; pagination: { page: number; pageSize: number; total: number; totalPages: number } }>(`/documents${query ? `?${query}` : ''}`, { method: 'GET' });
}

export function getManagerOptions() {
  return authRequest<{ managers: ManagerOption[] }>('/employees/manager-options', { method: 'GET' });
}

export function saveEmployee(id: string | null, values: Record<string, FormDataEntryValue>) {
  return authRequest<{ employee: Employee }>(id ? `/employees/${id}` : '/employees', {
    method: id ? 'PATCH' : 'POST', body: values,
  });
}

export function changeEmployeeStatus(id: string, employmentStatus: EmploymentStatus) {
  return authRequest<{ employee: Employee }>(`/employees/${id}/status`, { method: 'PATCH', body: { employmentStatus } });
}

export function archiveEmployee(id: string) {
  return authRequest<{ id: string; archived: boolean }>(`/employees/${id}`, { method: 'DELETE' });
}

export function restoreEmployee(id: string) {
  return authRequest<{ employee: Employee }>(`/employees/${id}/restore`, { method: 'PATCH' });
}

export function getEmployeeDocuments(id: string) {
  return authRequest<{ documents: EmployeeDocument[] }>(`/employees/${id}/documents`, { method: 'GET' });
}

async function uploadForm(path: string, data: FormData) {
  const send = () => fetch(`${apiBaseUrl}${path}`, { method: 'POST', credentials: 'include', body: data });
  let response = await send();
  if (response.status === 401) {
    try { await refreshSession(); response = await send(); } catch { /* keep original response */ }
  }
  const payload = await response.json() as { success: boolean; data?: unknown; error?: { message?: string; code?: string } };
  if (!response.ok) throw new AuthApiError(payload.error?.message ?? 'The file could not be uploaded.', payload.error?.code);
  return payload.data;
}

async function uploadFile(path: string, field: string, file: File) {
  const data = new FormData(); data.append(field, file);
  return uploadForm(path, data);
}

export function uploadEmployeeDocument(id: string, file: File, category: DocumentCategory) {
  const data = new FormData(); data.append('category', category); data.append('document', file);
  return uploadForm(`/employees/${id}/documents`, data);
}

export const deleteEmployeeDocument = (employeeId: string, documentId: string) =>
  authRequest<{ id: string; deleted: boolean }>(`/employees/${employeeId}/documents/${documentId}`, { method: 'DELETE', body: {} });

export function uploadEmployeePhoto(id: string, file: File) {
  return uploadFile(`/employees/${id}/photo`, 'photo', file);
}

async function privateDownload(path: string) {
  const send = () => fetch(`${apiBaseUrl}${path}`, { credentials: 'include' });
  let response = await send();
  if (response.status === 401) {
    try { await refreshSession(); response = await send(); } catch { /* keep original response */ }
  }
  if (!response.ok) {
    const payload = await response.json() as { error?: { message?: string; code?: string } };
    throw new AuthApiError(payload.error?.message ?? 'The file could not be opened.', payload.error?.code);
  }
  return response.blob();
}

export const downloadPrivateFile = privateDownload;
export const downloadEmployeeDocument = (url: string) => privateDownload(url);
export const downloadEmployeePhoto = (url: string) => privateDownload(url);

export async function exportEmployees(filters: EmployeeFilters = {}) {
  const query = queryString(filters);
  return privateDownload(`/employees/export.csv${query ? `?${query}` : ''}`);
}

export function roleAllowsEmployeeManagement(role: AuthRole) {
  return role === 'super_admin' || role === 'hr_manager';
}
