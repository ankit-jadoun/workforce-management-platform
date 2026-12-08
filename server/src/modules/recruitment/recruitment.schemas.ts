import { z } from 'zod';
import { interviewStatuses, interviewTypes } from './interview.model.js';
import { jobStatuses, jobTypes } from './job-opening.model.js';

const id = z.string().regex(/^[a-f\d]{24}$/i);
const optionalDate = z.preprocess((value) => value === '' || value == null ? undefined : value, z.coerce.date().optional());
const optionalId = z.preprocess((value) => value === '' ? undefined : value, id.optional());
export const applicationStatuses = ['applied', 'screening', 'interview', 'offer', 'hired', 'rejected', 'withdrawn'] as const;

const candidateFields = {
  fullName: z.string().trim().min(2).max(100), email: z.email().trim().toLowerCase(), phone: z.string().trim().max(30).default(''),
};
export const createJobSchema = z.object({
  title: z.string().trim().min(3).max(120), department: z.string().trim().max(80).default(''),
  location: z.string().trim().max(100).default(''), employmentType: z.enum(jobTypes),
  description: z.string().trim().max(3000).default(''), headcount: z.coerce.number().int().min(1).max(100).default(1),
  closingDate: optionalDate,
});
export const updateJobSchema = z.object({ status: z.enum(jobStatuses).optional(), description: z.string().trim().max(3000).optional(), closingDate: optionalDate });
export const createApplicationSchema = z.object({ jobId: id, candidate: z.object(candidateFields), source: z.string().trim().max(80).default('Direct'), notes: z.string().trim().max(1500).default('') });
export const updateApplicationSchema = z.object({ status: z.enum(applicationStatuses).optional(), notes: z.string().trim().max(1500).optional() });
export const hiredEmployeeProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(80), email: z.email().trim().toLowerCase(),
  phone: z.preprocess((value) => value === '' ? undefined : value, z.string().trim().max(30).optional()),
  departmentId: id, designationId: id,
  employmentType: z.enum(['full_time', 'part_time', 'contract']), joiningDate: z.coerce.date(),
  salaryAmount: z.preprocess((value) => value === '' ? undefined : value, z.coerce.number().nonnegative()),
  salaryCurrency: z.enum(['INR', 'USD', 'EUR', 'GBP']).default('INR'),
  reportingManagerId: optionalId, workLocation: z.string().trim().min(1).max(100),
});
export const createInterviewSchema = z.object({ scheduledAt: z.coerce.date(), type: z.enum(interviewTypes), interviewerId: id.optional() });
export const updateInterviewSchema = z.object({
  status: z.enum(interviewStatuses).optional(), rating: z.coerce.number().int().min(1).max(5).nullable().optional(),
  feedback: z.string().trim().max(1500).optional(),
}).refine((value) => value.status !== 'completed' || (value.rating != null && (value.feedback?.length ?? 0) >= 10), {
  path: ['feedback'], message: 'Add a rating and at least 10 characters of feedback to complete the interview.',
});
