import type { LeaveStatus, LeaveType } from '@/services/leave-api';

export const leaveTypeLabels: Record<LeaveType, string> = {
  casual: 'Casual', sick: 'Sick', earned: 'Earned', unpaid: 'Unpaid',
};
export const leaveStatusLabels: Record<LeaveStatus, string> = {
  pending: 'In review', approved: 'Approved', rejected: 'Declined', cancelled: 'Cancelled',
};
