import { z } from 'zod';
import { leaveTypes, paidLeaveTypes } from './leave.model.js';

const dateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use a valid calendar date.').refine((value) => {
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}, 'Use a valid calendar date.');

export const leaveRequestSchema = z.object({
  leaveType: z.enum(leaveTypes), startDate: dateOnly, endDate: dateOnly,
  reason: z.string().trim().min(4).max(600),
});

export const leaveReviewSchema = z.object({
  decision: z.enum(['approved', 'rejected']), reviewNote: z.string().trim().max(400).default(''),
}).superRefine((value, context) => {
  if (value.decision === 'rejected' && value.reviewNote.length < 3) {
    context.addIssue({ code: 'custom', path: ['reviewNote'], message: 'Add a short reason when rejecting a request.' });
  }
});

export const leaveBalanceSchema = z.object({
  year: z.coerce.number().int().min(2020).max(2100),
  leaveType: z.enum(paidLeaveTypes), entitledDays: z.number().int().min(0).max(366),
});

export const leaveMonthSchema = z.object({ month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/).optional() });
export const leaveYearSchema = z.coerce.number().int().min(2020).max(2100);
