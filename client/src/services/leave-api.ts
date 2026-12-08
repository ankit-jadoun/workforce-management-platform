import { authRequest } from './auth-api';

export type LeaveType = 'casual' | 'sick' | 'earned' | 'unpaid';
export type PaidLeaveType = Exclude<LeaveType, 'unpaid'>;
export type LeaveStatus = 'pending' | 'approved' | 'rejected' | 'cancelled';
export type LeaveRequest = {
  id: string; employeeId: string; employeeName: string; employeeCode: string; isOwn: boolean;
  leaveType: LeaveType; startDate: string; endDate: string; calendarDays: number; reason: string;
  status: LeaveStatus; reviewNote: string; createdAt: string;
};
export type LeaveBalance = {
  employeeId: string; employeeCode: string; employeeName: string; department: string; isOwn: boolean; year: number;
  leaveTypes: Record<LeaveType, { entitledDays: number; usedDays: number }>;
};
export type LeaveCalendarEvent = { id: string; employeeName: string; leaveType: LeaveType; startDate: string; endDate: string };

export const getLeaveRequests = () => authRequest<{ requests: LeaveRequest[]; today: string }>('/leaves', { method: 'GET' });
export const getLeaveBalances = (year: number) => authRequest<{ year: number; balances: LeaveBalance[] }>(`/leaves/balances?year=${year}`, { method: 'GET' });
export const getLeaveCalendar = (month: string) => authRequest<{ month: string; events: LeaveCalendarEvent[] }>(`/leaves/calendar?month=${month}`, { method: 'GET' });
export const submitLeaveRequest = (input: { leaveType: LeaveType; startDate: string; endDate: string; reason: string }) =>
  authRequest<{ id: string; status: LeaveStatus; calendarDays: number }>('/leaves', { method: 'POST', body: input });
export const cancelLeaveRequest = (id: string) => authRequest<{ id: string; status: LeaveStatus }>(`/leaves/${id}`, { method: 'DELETE' });
export const reviewLeaveRequest = (id: string, decision: 'approved' | 'rejected', reviewNote: string) =>
  authRequest<{ id: string; status: LeaveStatus }>(`/leaves/${id}`, { method: 'PATCH', body: { decision, reviewNote } });
export const updateLeaveEntitlement = (employeeId: string, year: number, leaveType: PaidLeaveType, entitledDays: number) =>
  authRequest(`/leaves/balances/${employeeId}`, { method: 'PUT', body: { year, leaveType, entitledDays } });
