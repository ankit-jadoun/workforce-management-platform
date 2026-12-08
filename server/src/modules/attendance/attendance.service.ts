import { Types } from 'mongoose';
import { AppError } from '../../utils/app-error.js';
import type { AuthContext } from '../auth/auth.types.js';
import { Employee } from '../employees/employee.model.js';
import { Attendance } from './attendance.model.js';
import { AttendanceCorrection } from './correction.model.js';
import { currentEmployee } from './attendance.query.js';
import { attendanceLocalInstant, dateKeyAt, isShiftEnded, lateMinutesAt, nextDateKey, workMetrics } from './attendance.time.js';

function assertNotFuture(date: string) {
  if (date > dateKeyAt(new Date())) throw new AppError(400, 'DATE_IN_FUTURE', 'Attendance cannot be marked for a future date.');
}

export async function checkIn(actor: AuthContext) {
  const employee = await currentEmployee(actor);
  const now = new Date();
  const dateKey = dateKeyAt(now);
  const openShift = await Attendance.findOne({ employeeId: employee._id, checkInAt: { $ne: null }, checkOutAt: null });
  if (openShift) throw new AppError(409, 'SHIFT_ALREADY_OPEN', 'Check out of your open attendance record first.');
  const record = await Attendance.findOne({ employeeId: employee._id, dateKey });
  if (record?.checkInAt) throw new AppError(409, 'ALREADY_CHECKED_IN', 'You have already checked in today.');
  const attendance = record ?? new Attendance({ employeeId: employee._id, dateKey, createdBy: actor.userId });
  attendance.checkInAt = now;
  attendance.checkOutAt = null;
  attendance.workedMinutes = 0;
  attendance.lateMinutes = lateMinutesAt(now);
  attendance.earlyLeaveMinutes = 0;
  attendance.status = attendance.lateMinutes ? 'late' : 'present';
  attendance.updatedBy = new Types.ObjectId(actor.userId);
  await attendance.save();
  return { checkInAt: now.toISOString(), status: attendance.status, lateMinutes: attendance.lateMinutes };
}

export async function checkOut(actor: AuthContext) {
  const employee = await currentEmployee(actor);
  const record = await Attendance.findOne({ employeeId: employee._id, checkInAt: { $ne: null }, checkOutAt: null }).sort({ checkInAt: -1 });
  if (!record?.checkInAt) throw new AppError(409, 'NO_OPEN_SHIFT', 'Check in before checking out.');
  const now = new Date();
  if (now <= record.checkInAt) throw new AppError(400, 'CHECKOUT_INVALID', 'Check-out must be after check-in.');
  const metrics = workMetrics(record.dateKey, record.checkInAt, now);
  record.checkOutAt = now;
  record.workedMinutes = metrics.workedMinutes;
  record.lateMinutes = metrics.lateMinutes;
  record.earlyLeaveMinutes = metrics.earlyLeaveMinutes;
  record.status = metrics.status;
  record.updatedBy = new Types.ObjectId(actor.userId);
  await record.save();
  return { checkOutAt: now.toISOString(), ...metrics };
}

export async function markAbsences(actor: AuthContext, date: string) {
  assertNotFuture(date);
  if (!isShiftEnded(date)) throw new AppError(400, 'SHIFT_NOT_ENDED', 'Mark absences after the configured shift has ended.');
  const employees = await Employee.find({
    isDeleted: false, employmentStatus: { $in: ['active', 'probation'] }, joiningDate: { $lte: new Date(`${date}T23:59:59.999Z`) },
  }).select('_id').lean();
  if (!employees.length) return { date, created: 0 };
  const result = await Attendance.bulkWrite(employees.map((employee) => ({
    updateOne: {
      filter: { employeeId: employee._id, dateKey: date },
      update: { $setOnInsert: { employeeId: employee._id, dateKey: date, status: 'absent', createdBy: actor.userId, updatedBy: actor.userId } },
      upsert: true,
    },
  })), { ordered: false });
  return { date, created: result.upsertedCount };
}

export async function requestCorrection(actor: AuthContext, input: { date: string; checkInAt?: string; checkOutAt?: string; reason: string }) {
  assertNotFuture(input.date);
  const employee = await currentEmployee(actor);
  const checkInAt = input.checkInAt ? attendanceLocalInstant(input.checkInAt) : undefined;
  const checkOutAt = input.checkOutAt ? attendanceLocalInstant(input.checkOutAt) : undefined;
  if ((checkInAt && checkInAt > new Date()) || (checkOutAt && checkOutAt > new Date())) {
    throw new AppError(400, 'TIME_IN_FUTURE', 'Correction times must be in the past.');
  }
  if (checkInAt && dateKeyAt(checkInAt) !== input.date) throw new AppError(400, 'CHECKIN_DATE_MISMATCH', 'Check-in must fall on the requested attendance date.');
  if (checkInAt && checkOutAt && checkOutAt <= checkInAt) throw new AppError(400, 'TIME_RANGE_INVALID', 'Check-out must be after check-in.');
  const existing = await Attendance.findOne({ employeeId: employee._id, dateKey: input.date }).select('checkInAt').lean();
  const effectiveCheckIn = checkInAt ?? existing?.checkInAt;
  if (checkOutAt && !effectiveCheckIn) throw new AppError(400, 'CHECKIN_REQUIRED', 'Add a check-in time before correcting check-out.');
  if (checkOutAt && effectiveCheckIn && checkOutAt <= effectiveCheckIn) throw new AppError(400, 'TIME_RANGE_INVALID', 'Check-out must be after check-in.');
  if (checkOutAt && effectiveCheckIn && dateKeyAt(checkOutAt) !== input.date && dateKeyAt(checkOutAt) !== nextDateKey(input.date)) {
    throw new AppError(400, 'CHECKOUT_DATE_INVALID', 'Check-out must be on the same or following local date.');
  }
  const pending = await AttendanceCorrection.findOne({ employeeId: employee._id, dateKey: input.date, status: 'pending' }).lean();
  if (pending) throw new AppError(409, 'CORRECTION_PENDING', 'A correction request is already pending for this date.');
  await AttendanceCorrection.create({ employeeId: employee._id, dateKey: input.date, requestedCheckInAt: checkInAt ?? null,
    requestedCheckOutAt: checkOutAt ?? null, reason: input.reason });
  return { submitted: true };
}

export async function reviewCorrection(actor: AuthContext, id: string, decision: 'approved' | 'rejected', reviewNote: string) {
  if (!Types.ObjectId.isValid(id)) throw new AppError(404, 'CORRECTION_NOT_FOUND', 'Correction request not found.');
  const request = await AttendanceCorrection.findById(id);
  if (!request || request.status !== 'pending') throw new AppError(409, 'CORRECTION_NOT_PENDING', 'This correction is no longer pending.');
  if (decision === 'approved') {
    const existing = await Attendance.findOne({ employeeId: request.employeeId, dateKey: request.dateKey });
    const checkInAt = request.requestedCheckInAt ?? existing?.checkInAt;
    const checkOutAt = request.requestedCheckOutAt ?? existing?.checkOutAt;
    if (!checkInAt) throw new AppError(400, 'CHECKIN_REQUIRED', 'A check-in time is needed before this correction can be approved.');
    if (checkOutAt && checkOutAt <= checkInAt) throw new AppError(400, 'TIME_RANGE_INVALID', 'Check-out must be after check-in.');
    if (checkOutAt && dateKeyAt(checkOutAt) !== request.dateKey && dateKeyAt(checkOutAt) !== nextDateKey(request.dateKey)) {
      throw new AppError(400, 'CHECKOUT_DATE_INVALID', 'Check-out must be on the same or following local date.');
    }
    const metrics = checkOutAt ? workMetrics(request.dateKey, checkInAt, checkOutAt) : {
      workedMinutes: 0, lateMinutes: lateMinutesAt(checkInAt), earlyLeaveMinutes: 0,
      status: lateMinutesAt(checkInAt) ? 'late' : 'present',
    };
    const attendance = existing ?? new Attendance({ employeeId: request.employeeId, dateKey: request.dateKey, createdBy: actor.userId });
    attendance.checkInAt = checkInAt;
    attendance.checkOutAt = checkOutAt ?? null;
    attendance.workedMinutes = metrics.workedMinutes;
    attendance.lateMinutes = metrics.lateMinutes;
    attendance.earlyLeaveMinutes = metrics.earlyLeaveMinutes;
    attendance.status = metrics.status;
    attendance.updatedBy = new Types.ObjectId(actor.userId);
    await attendance.save();
  }
  request.status = decision;
  request.reviewNote = reviewNote;
  request.reviewedBy = new Types.ObjectId(actor.userId);
  request.reviewedAt = new Date();
  await request.save();
  return { id, status: request.status };
}
