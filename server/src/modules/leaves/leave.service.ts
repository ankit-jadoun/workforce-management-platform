import { Types } from 'mongoose';
import { AppError } from '../../utils/app-error.js';
import type { AuthContext } from '../auth/auth.types.js';
import { dateKeyAt } from '../attendance/attendance.time.js';
import { currentLeaveEmployee, assertCanManageLeave, assertCanReviewLeave } from './leave.access.js';
import { releaseLeaveDays, reserveLeaveDays, setLeaveEntitlement } from './leave.balance.service.js';
import { inclusiveCalendarDays } from './leave.dates.js';
import { assertEmployeeExists, findRequest } from './leave.query.js';
import { LeaveRequest } from './leave.model.js';
import type { leaveTypes, paidLeaveTypes } from './leave.model.js';
import { notifyLeaveReviewed, notifyLeaveSafely, notifyLeaveSubmitted } from './leave.notifications.js';

type LeaveType = typeof leaveTypes[number];
type PaidLeaveType = typeof paidLeaveTypes[number];
type RequestInput = { leaveType: LeaveType; startDate: string; endDate: string; reason: string };

export async function createLeaveRequest(actor: AuthContext, input: RequestInput) {
  if (input.endDate < input.startDate) throw new AppError(400, 'LEAVE_RANGE_INVALID', 'End date must be on or after the start date.');
  if (input.startDate.slice(0, 4) !== input.endDate.slice(0, 4)) {
    throw new AppError(400, 'LEAVE_YEAR_BOUNDARY', 'A leave request must stay within one calendar year.');
  }
  if (input.startDate < dateKeyAt(new Date())) throw new AppError(400, 'LEAVE_IN_PAST', 'New leave requests must start today or later.');
  const employee = await currentLeaveEmployee(actor);
  const overlap = await LeaveRequest.exists({
    employeeId: employee._id, status: { $in: ['pending', 'approved'] },
    startDate: { $lte: input.endDate }, endDate: { $gte: input.startDate },
  });
  if (overlap) throw new AppError(409, 'LEAVE_OVERLAP', 'You already have a pending or approved request for these dates.');
  const request = await LeaveRequest.create({ ...input, employeeId: employee._id, calendarDays: inclusiveCalendarDays(input.startDate, input.endDate) });
  notifyLeaveSafely(notifyLeaveSubmitted({ employeeId: String(employee._id), leaveType: request.leaveType, startDate: request.startDate, endDate: request.endDate }));
  return { id: String(request._id), status: request.status, calendarDays: request.calendarDays };
}

export async function cancelLeaveRequest(actor: AuthContext, id: string) {
  if (!Types.ObjectId.isValid(id)) throw new AppError(404, 'LEAVE_REQUEST_NOT_FOUND', 'Leave request not found.');
  const employee = await currentLeaveEmployee(actor);
  const result = await LeaveRequest.findOneAndUpdate({ _id: id, employeeId: employee._id, status: 'pending' }, {
    $set: { status: 'cancelled' },
  }, { returnDocument: 'after' });
  if (result) return { id: String(result._id), status: result.status };
  const request = await findRequest(id);
  if (String(request.employeeId) !== String(employee._id)) throw new AppError(404, 'LEAVE_REQUEST_NOT_FOUND', 'Leave request not found.');
  throw new AppError(409, 'LEAVE_NOT_PENDING', 'Only pending leave requests can be cancelled.');
}

export async function reviewLeaveRequest(actor: AuthContext, id: string, decision: 'approved' | 'rejected', reviewNote: string) {
  const request = await findRequest(id);
  await assertCanReviewLeave(actor, String(request.employeeId));
  if (request.status !== 'pending') throw new AppError(409, 'LEAVE_NOT_PENDING', 'This leave request is no longer pending.');

  const year = Number(request.startDate.slice(0, 4));
  const type = request.leaveType as LeaveType;
  let reserved = false;
  if (decision === 'approved') {
    await reserveLeaveDays(request.employeeId, year, type, request.calendarDays, actor.userId);
    reserved = true;
  }
  let updated;
  try {
    updated = await LeaveRequest.findOneAndUpdate({ _id: request._id, status: 'pending' }, {
      $set: { status: decision, reviewNote, reviewedBy: new Types.ObjectId(actor.userId), reviewedAt: new Date() },
    }, { returnDocument: 'after' });
  } catch (error) {
    if (reserved) await releaseLeaveDays(request.employeeId, year, type, request.calendarDays, actor.userId);
    throw error;
  }
  if (!updated) {
    if (reserved) await releaseLeaveDays(request.employeeId, year, type, request.calendarDays, actor.userId);
    throw new AppError(409, 'LEAVE_NOT_PENDING', 'This leave request has already been reviewed.');
  }
  notifyLeaveSafely(notifyLeaveReviewed({
    employeeId: String(updated.employeeId), leaveType: updated.leaveType,
    startDate: updated.startDate, endDate: updated.endDate, decision,
    ...(decision === 'rejected' ? { reviewNote } : {}),
  }));
  return { id: String(updated._id), status: updated.status };
}

export async function updateLeaveBalance(
  actor: AuthContext, employeeId: string, input: { year: number; leaveType: PaidLeaveType; entitledDays: number },
) {
  await assertCanManageLeave(actor, employeeId);
  const employee = await assertEmployeeExists(employeeId);
  return setLeaveEntitlement(employee._id, input.year, input.leaveType, input.entitledDays, actor.userId);
}
