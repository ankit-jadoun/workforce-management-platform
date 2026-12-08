import { authRequest } from './auth-api';

export type PerformanceEmployee = { id: string; fullName: string; employeeId: string; canManageDetails: boolean };
export type PerformanceKpi = { _id?: string; name: string; target: number; actual: number; unit: string };
export type PerformanceGoal = {
  id: string; employeeId: string; employeeName: string; employeeNumber: string; title: string; description: string;
  category: 'delivery' | 'quality' | 'growth' | 'collaboration' | 'leadership' | 'other';
  startDate: string; targetDate: string; status: 'not_started' | 'in_progress' | 'at_risk' | 'completed' | 'paused';
  progress: number; kpis: PerformanceKpi[]; canEditProgress: boolean; canManageDetails: boolean;
};
export type PerformanceReview = {
  id: string; employeeId: string; employeeName: string; employeeNumber: string; period: string;
  selfRating: number; selfSummary: string; strengths: string; developmentAreas: string;
  managerRating: number | null; managerFeedback: string; developmentPlan: string;
  status: 'self_submitted' | 'completed'; submittedAt: string; completedAt: string | null; canReview: boolean;
};
export type PerformanceData = { goals: PerformanceGoal[]; reviews: PerformanceReview[]; employees: PerformanceEmployee[] };

export const getPerformance = () => authRequest<PerformanceData>('/performance', { method: 'GET' });
export const createGoal = (values: Record<string, unknown>) => authRequest<{ goal: { id: string } }>('/performance/goals', { method: 'POST', body: values });
export const updateGoal = (id: string, values: Record<string, unknown>) => authRequest(`/performance/goals/${id}`, { method: 'PATCH', body: values });
export const deleteGoal = (id: string) => authRequest(`/performance/goals/${id}`, { method: 'DELETE', body: {} });
export const submitSelfReview = (values: Record<string, unknown>) => authRequest('/performance/reviews/self', { method: 'POST', body: values });
export const submitManagerReview = (id: string, values: Record<string, unknown>) => authRequest(`/performance/reviews/${id}/manager`, { method: 'POST', body: values });
