import { Types } from 'mongoose';
import { AppError } from '../../utils/app-error.js';
import { LeaveBalance } from './leave-balance.model.js';
import type { leaveTypes, paidLeaveTypes } from './leave.model.js';

type LeaveType = typeof leaveTypes[number];
type PaidLeaveType = typeof paidLeaveTypes[number];

export function ensureLeaveBalance(employeeId: Types.ObjectId, year: number, userId: string) {
  return LeaveBalance.findOneAndUpdate({ employeeId, year }, {
    $setOnInsert: { employeeId, year, updatedBy: new Types.ObjectId(userId) },
  }, { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }).catch(async (error: { code?: number }) => {
    if (error.code !== 11000) throw error;
    const existing = await LeaveBalance.findOne({ employeeId, year });
    if (!existing) throw error;
    return existing;
  });
}

export async function reserveLeaveDays(employeeId: Types.ObjectId, year: number, type: LeaveType, days: number, userId: string) {
  await ensureLeaveBalance(employeeId, year, userId);
  const path = `usedDays.${type}`;
  if (type === 'unpaid') {
    await LeaveBalance.updateOne({ employeeId, year }, {
      $inc: { [path]: days }, $set: { updatedBy: new Types.ObjectId(userId) },
    });
    return;
  }
  const entitlement = `entitledDays.${type}`;
  const used = `usedDays.${type}`;
  const result = await LeaveBalance.findOneAndUpdate({ employeeId, year, $expr: {
    $gte: [{ $subtract: [`$${entitlement}`, `$${used}`] }, days],
  } }, { $inc: { [path]: days }, $set: { updatedBy: new Types.ObjectId(userId) } }, { returnDocument: 'after' });
  if (!result) throw new AppError(409, 'LEAVE_BALANCE_LOW', 'There are not enough remaining days for this leave type.');
}

export async function releaseLeaveDays(employeeId: Types.ObjectId, year: number, type: LeaveType, days: number, userId: string) {
  await LeaveBalance.updateOne({ employeeId, year }, {
    $inc: { [`usedDays.${type}`]: -days }, $set: { updatedBy: new Types.ObjectId(userId) },
  });
}

export async function setLeaveEntitlement(
  employeeId: Types.ObjectId, year: number, type: PaidLeaveType, entitledDays: number, userId: string,
) {
  await ensureLeaveBalance(employeeId, year, userId);
  const result = await LeaveBalance.updateOne({ employeeId, year, $expr: {
    $gte: [entitledDays, `$usedDays.${type}`],
  } }, {
    $set: { [`entitledDays.${type}`]: entitledDays, updatedBy: new Types.ObjectId(userId) },
  });
  if (!result.modifiedCount) {
    const exists = await LeaveBalance.exists({ employeeId, year });
    if (!exists) throw new AppError(404, 'LEAVE_BALANCE_NOT_FOUND', 'Leave balance not found.');
    const current = await LeaveBalance.findOne({ employeeId, year }).select(`usedDays.${type}`).lean();
    if (Number(current?.usedDays?.[type] ?? 0) > entitledDays) {
      throw new AppError(409, 'ENTITLEMENT_BELOW_USED', 'Allowance cannot be lower than already approved leave.');
    }
  }
  return { employeeId: String(employeeId), year, leaveType: type, entitledDays };
}
