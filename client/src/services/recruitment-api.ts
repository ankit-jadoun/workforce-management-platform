import { authRequest } from './auth-api';

export type JobStatus = 'open' | 'paused' | 'closed';
export type ApplicationStatus = 'applied' | 'screening' | 'interview' | 'offer' | 'hired' | 'rejected' | 'withdrawn';
export type RecruitmentJob = {
  id: string; title: string; department: string; location: string; employmentType: string; description: string;
  headcount: number; status: JobStatus; closingDate: string | null; createdAt: string;
};
export type RecruitmentInterview = {
  id: string; scheduledAt: string; type: 'video' | 'phone' | 'in_person'; status: 'scheduled' | 'completed' | 'cancelled';
  rating: number | null; feedback: string; interviewerId: string; interviewerName: string;
};
export type RecruitmentApplication = {
  id: string; status: ApplicationStatus; source: string; notes: string; createdAt: string;
  candidate: { id: string; fullName: string; email: string; phone: string } | null;
  job: { id: string; title: string; department: string; location: string; employmentType: string } | null;
  employeeProfile: { id: string; employeeId: string; fullName: string } | null; interviews: RecruitmentInterview[];
};
export type Interviewer = { id: string; fullName: string; role: string };
export type RecruitmentData = { jobs: RecruitmentJob[]; applications: RecruitmentApplication[]; interviewers: Interviewer[] };

export const getRecruitment = () => authRequest<RecruitmentData>('/recruitment', { method: 'GET' });
export const createJob = (values: Record<string, unknown>) => authRequest('/recruitment/jobs', { method: 'POST', body: values });
export const updateJob = (id: string, values: Record<string, unknown>) => authRequest(`/recruitment/jobs/${id}`, { method: 'PATCH', body: values });
export const createApplication = (values: Record<string, unknown>) => authRequest('/recruitment/applications', { method: 'POST', body: values });
export const updateApplication = (id: string, values: Record<string, unknown>) => authRequest(`/recruitment/applications/${id}`, { method: 'PATCH', body: values });
export const createHiredEmployeeProfile = (id: string, values: Record<string, unknown>) =>
  authRequest<{ employee: { id: string; employeeId: string; fullName: string } }>(`/recruitment/applications/${id}/employee-profile`, { method: 'POST', body: values });
export const createInterview = (applicationId: string, values: Record<string, unknown>) => authRequest(`/recruitment/applications/${applicationId}/interviews`, { method: 'POST', body: values });
export const updateInterview = (id: string, values: Record<string, unknown>) => authRequest(`/recruitment/interviews/${id}`, { method: 'PATCH', body: values });
