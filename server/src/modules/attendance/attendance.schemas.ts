import { z } from 'zod';

const dateKey = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((value) => {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day)).toISOString().slice(0, 10) === value;
});
const monthKey = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);
const localTime = z.string().regex(/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d$/);
export const attendanceListSchema = z.object({
  date: dateKey.optional(), month: monthKey.optional(),
});
export const absenceSchema = z.object({ date: dateKey });
export const correctionSchema = z.object({
  date: dateKey, checkInAt: localTime.optional(), checkOutAt: localTime.optional(),
  reason: z.string().trim().min(10).max(500),
}).refine((value) => value.checkInAt || value.checkOutAt, { message: 'Provide at least one corrected time.' });
export const correctionReviewSchema = z.object({
  decision: z.enum(['approved', 'rejected']), reviewNote: z.string().trim().max(300).optional().default(''),
});
