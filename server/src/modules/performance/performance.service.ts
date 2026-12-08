import { Types } from 'mongoose';
import type { AuthContext } from '../auth/auth.types.js';
import { AppError } from '../../utils/app-error.js';
import { Employee } from '../employees/employee.model.js';
import { PerformanceGoal } from './performance-goal.model.js';
import { PerformanceReview } from './performance-review.model.js';
import { assertCanEditPerformance, assertCanReviewEmployee, isPerformanceAdmin } from './performance.access.js';
import type { createGoalSchema, managerReviewSchema, selfReviewSchema, updateGoalSchema } from './performance.schemas.js';
import type { z } from 'zod';

type NewGoal = z.infer<typeof createGoalSchema>;
type GoalUpdate = z.infer<typeof updateGoalSchema>;
type SelfReview = z.infer<typeof selfReviewSchema>;
type ManagerReview = z.infer<typeof managerReviewSchema>;

export async function createPerformanceGoal(actor: AuthContext, input: NewGoal) {
  await assertCanEditPerformance(actor, input.employeeId);
  const goal = await PerformanceGoal.create({ ...input, createdBy: actor.userId, updatedBy: actor.userId });
  return { id: String(goal._id), employeeId: String(goal.employeeId), title: goal.title, status: goal.status };
}

export async function updatePerformanceGoal(actor: AuthContext, goalId: string, input: GoalUpdate) {
  if (!Types.ObjectId.isValid(goalId)) throw new AppError(404, 'GOAL_NOT_FOUND', 'Goal not found.');
  const goal = await PerformanceGoal.findById(goalId);
  if (!goal) throw new AppError(404, 'GOAL_NOT_FOUND', 'Goal not found.');
  await assertCanEditPerformance(actor, String(goal.employeeId));
  const employee = await Employee.findById(goal.employeeId).select('userId').lean();
  const selfEdit = employee?.userId && String(employee.userId) === actor.userId;
  if (selfEdit && !isPerformanceAdmin(actor)) {
    if (['title', 'description', 'category', 'startDate', 'targetDate'].some((key) => key in input)) {
      throw new AppError(403, 'GOAL_DETAILS_RESTRICTED', 'Only HR or your manager can change goal details.');
    }
    if (input.progress !== undefined) goal.progress = input.progress;
    if (input.status !== undefined) goal.status = input.status;
    if (input.kpis) {
      if (input.kpis.length !== goal.kpis.length) throw new AppError(400, 'KPI_SET_CHANGED', 'You can update KPI results, but cannot add or remove KPIs.');
      input.kpis.forEach((item, index) => { goal.kpis[index]!.actual = item.actual; });
    }
  } else Object.assign(goal, input);
  goal.updatedBy = new Types.ObjectId(actor.userId);
  await goal.save();
  return { id: String(goal._id), status: goal.status, progress: goal.progress, updatedAt: goal.updatedAt };
}

export async function deletePerformanceGoal(actor: AuthContext, goalId: string) {
  if (!Types.ObjectId.isValid(goalId)) throw new AppError(404, 'GOAL_NOT_FOUND', 'Goal not found.');
  const goal = await PerformanceGoal.findById(goalId);
  if (!goal) throw new AppError(404, 'GOAL_NOT_FOUND', 'Goal not found.');
  await assertCanEditPerformance(actor, String(goal.employeeId));
  const employee = await Employee.findById(goal.employeeId).select('userId').lean();
  if (!isPerformanceAdmin(actor) && (!employee?.userId || String(employee.userId) === actor.userId)) {
    throw new AppError(403, 'GOAL_DELETE_FORBIDDEN', 'Only HR or your manager can remove this goal.');
  }
  await goal.deleteOne();
  return { id: goalId, deleted: true };
}

export async function submitSelfReview(actor: AuthContext, input: SelfReview) {
  const employee = await Employee.findOne({ userId: actor.userId, isDeleted: false }).select('_id').lean();
  if (!employee) throw new AppError(404, 'EMPLOYEE_NOT_LINKED', 'Your account does not have an employee profile yet.');
  const existing = await PerformanceReview.findOne({ employeeId: employee._id, period: input.period });
  if (existing?.status === 'completed') throw new AppError(409, 'REVIEW_COMPLETED', 'This review has already been completed.');
  const review = existing ?? new PerformanceReview({ employeeId: employee._id, period: input.period });
  Object.assign(review, input, { status: 'self_submitted', submittedAt: new Date() });
  try { await review.save(); }
  catch (error) {
    if (error && typeof error === 'object' && 'code' in error && error.code === 11000) {
      throw new AppError(409, 'REVIEW_ALREADY_EXISTS', 'A review for this period already exists.');
    }
    throw error;
  }
  return { id: String(review._id), period: review.period, status: review.status };
}

export async function completeManagerReview(actor: AuthContext, reviewId: string, input: ManagerReview) {
  if (!Types.ObjectId.isValid(reviewId)) throw new AppError(404, 'REVIEW_NOT_FOUND', 'Review not found.');
  const review = await PerformanceReview.findById(reviewId);
  if (!review) throw new AppError(404, 'REVIEW_NOT_FOUND', 'Review not found.');
  await assertCanReviewEmployee(actor, String(review.employeeId));
  if (review.status === 'completed') throw new AppError(409, 'REVIEW_COMPLETED', 'This review has already been finalized.');
  Object.assign(review, input, { status: 'completed', reviewedBy: actor.userId, completedAt: new Date() });
  await review.save();
  return { id: String(review._id), period: review.period, status: review.status };
}
