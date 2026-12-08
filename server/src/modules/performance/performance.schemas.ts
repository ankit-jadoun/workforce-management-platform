import { z } from 'zod';
import { goalCategories, goalStatuses } from './performance-goal.model.js';

const id = z.string().regex(/^[a-f\d]{24}$/i);
const rating = z.coerce.number().int().min(1).max(5);
const kpiSchema = z.object({ name: z.string().trim().min(2).max(80), target: z.coerce.number(), actual: z.coerce.number().default(0), unit: z.string().trim().max(20).default('') });
const goalFields = {
  title: z.string().trim().min(3).max(120), description: z.string().trim().max(800).default(''),
  category: z.enum(goalCategories).default('delivery'), startDate: z.coerce.date(), targetDate: z.coerce.date(),
  status: z.enum(goalStatuses).default('not_started'), progress: z.coerce.number().min(0).max(100).default(0),
  kpis: z.array(kpiSchema).max(8).default([]),
};

export const createGoalSchema = z.object({ employeeId: id, ...goalFields }).refine((value) => value.targetDate >= value.startDate, {
  path: ['targetDate'], message: 'Target date must be on or after the start date.',
});
export const updateGoalSchema = z.object(goalFields).partial();
export const goalProgressSchema = z.object({ progress: z.coerce.number().min(0).max(100).optional(), status: z.enum(goalStatuses).optional(), kpis: z.array(kpiSchema).max(8).optional() });
export const selfReviewSchema = z.object({
  period: z.string().regex(/^\d{4}-Q[1-4]$/), selfRating: rating,
  selfSummary: z.string().trim().max(1200).default(''), strengths: z.string().trim().max(1000).default(''),
  developmentAreas: z.string().trim().max(1000).default(''),
});
export const managerReviewSchema = z.object({
  managerRating: rating, managerFeedback: z.string().trim().min(10).max(1500),
  developmentPlan: z.string().trim().max(1200).default(''),
});
