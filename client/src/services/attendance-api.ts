import { authRequest } from './auth-api';

export type AttendanceRow = {
  id: string; employeeId: string; employeeCode: string; employeeName: string; department: string; designation: string;
  date: string; checkInAt: string | null; checkOutAt: string | null; workedMinutes: number;
  lateMinutes: number; earlyLeaveMinutes: number; status: 'present' | 'late' | 'half_day' | 'absent';
};
export type AttendanceSummary = { present: number; late: number; half_day: number; absent: number };
export type AttendanceData = {
  attendance: AttendanceRow[]; summary: AttendanceSummary; date: string; today: string; month: string | null;
  settings: { timeZone: string; shiftStart: string; shiftEnd: string; graceMinutes: number; halfDayMinutes: number };
};
export type MonthlyAttendance = {
  employeeId: string; employeeCode: string; fullName: string; department: string; days: number;
  workedMinutes: number; present: number; late: number; halfDay: number; absent: number;
};
export type CorrectionRequest = {
  id: string; employeeId: string; employeeName: string; date: string; checkInAt: string | null;
  checkOutAt: string | null; reason: string; status: 'pending' | 'approved' | 'rejected'; reviewNote: string; createdAt: string;
};

export const getAttendance = (date?: string) => authRequest<AttendanceData>(`/attendance${date ? `?date=${date}` : ''}`, { method: 'GET' });
export const getMyAttendance = () => authRequest<AttendanceData>('/attendance/mine', { method: 'GET' });
export const getMonthlyAttendance = (month: string) => authRequest<{ month: string; rows: MonthlyAttendance[] }>(`/attendance/monthly?month=${month}`, { method: 'GET' });
export const getCorrectionRequests = () => authRequest<{ requests: CorrectionRequest[] }>('/attendance/corrections', { method: 'GET' });
export const checkIn = () => authRequest<{ checkInAt: string; status: string; lateMinutes: number }>('/attendance/check-in', { method: 'POST', body: {} });
export const checkOut = () => authRequest<{ checkOutAt: string; workedMinutes: number; status: string }>('/attendance/check-out', { method: 'POST', body: {} });
export const markAbsences = (date: string) => authRequest<{ date: string; created: number }>('/attendance/absences', { method: 'POST', body: { date } });
export const requestAttendanceCorrection = (input: Record<string, string>) =>
  authRequest<{ submitted: boolean }>('/attendance/corrections', { method: 'POST', body: input });
export const reviewAttendanceCorrection = (id: string, decision: 'approved' | 'rejected') =>
  authRequest<{ id: string; status: string }>(`/attendance/corrections/${id}`, { method: 'PATCH', body: { decision } });
