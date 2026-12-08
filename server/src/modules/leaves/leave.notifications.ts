import { Employee } from '../employees/employee.model.js';
import { User } from '../auth/user.model.js';
import { dispatchNotifications } from '../notifications/notification.service.js';

type LeaveNotice = { employeeId: string; leaveType: string; startDate: string; endDate: string; decision?: 'approved' | 'rejected'; reviewNote?: string };

async function reviewerIds(employeeId: string) {
  const employee = await Employee.findById(employeeId).select('reportingManagerId').lean();
  if (employee?.reportingManagerId) {
    const manager = await Employee.findById(employee.reportingManagerId).select('userId').lean();
    if (manager?.userId) return [String(manager.userId)];
  }
  const admins = await User.find({ role: { $in: ['super_admin', 'hr_manager'] }, isActive: true })
    .select('_id').limit(100).lean();
  return admins.map((user) => String(user._id));
}

export async function notifyLeaveSubmitted(input: LeaveNotice) {
  const recipientIds = await reviewerIds(input.employeeId);
  await dispatchNotifications({
    recipientIds, kind: 'leave', title: 'Leave request needs review',
    body: `${input.leaveType} leave: ${input.startDate} to ${input.endDate}.`, link: '/leaves',
  });
}

export async function notifyLeaveReviewed(input: LeaveNotice) {
  const employee = await Employee.findById(input.employeeId).select('userId').lean();
  if (!employee?.userId) return;
  const decision = input.decision ?? 'approved';
  const reason = input.reviewNote ? ` Note: ${input.reviewNote}` : '';
  await dispatchNotifications({
    recipientIds: [String(employee.userId)], kind: 'leave',
    title: decision === 'approved' ? 'Leave request approved' : 'Leave request declined',
    body: `${input.leaveType} leave (${input.startDate} to ${input.endDate}) was ${decision}.${reason}`.slice(0, 500),
    link: '/leaves',
  });
}

export function notifyLeaveSafely(task: Promise<unknown>) {
  void task.catch((error) => console.error('Leave notification could not be delivered.', error));
}
