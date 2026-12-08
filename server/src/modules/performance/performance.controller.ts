import type { Request, RequestHandler } from 'express';
import type { AuthenticatedRequest } from '../auth/auth.types.js';
import { getRouteParam } from '../../utils/route-param.js';
import { getPerformanceOverview } from './performance.query.js';
import { completeManagerReview, createPerformanceGoal, deletePerformanceGoal, submitSelfReview, updatePerformanceGoal } from './performance.service.js';
import { createGoalSchema, managerReviewSchema, selfReviewSchema, updateGoalSchema } from './performance.schemas.js';

const actor = (request: Request) => (request as AuthenticatedRequest).auth;
const param = (request: Request, key: string) => getRouteParam(request.params[key]);

export const performanceOverviewController: RequestHandler = async (request, response) => {
  response.json({ success: true, data: await getPerformanceOverview(actor(request)) });
};
export const createGoalController: RequestHandler = async (request, response) => {
  const input = createGoalSchema.parse(request.body);
  response.status(201).json({ success: true, data: { goal: await createPerformanceGoal(actor(request), input) } });
};
export const updateGoalController: RequestHandler = async (request, response) => {
  const input = updateGoalSchema.parse(request.body);
  response.json({ success: true, data: { goal: await updatePerformanceGoal(actor(request), param(request, 'goalId'), input) } });
};
export const deleteGoalController: RequestHandler = async (request, response) => {
  response.json({ success: true, data: await deletePerformanceGoal(actor(request), param(request, 'goalId')) });
};
export const selfReviewController: RequestHandler = async (request, response) => {
  const input = selfReviewSchema.parse(request.body);
  response.status(201).json({ success: true, data: { review: await submitSelfReview(actor(request), input) } });
};
export const managerReviewController: RequestHandler = async (request, response) => {
  const input = managerReviewSchema.parse(request.body);
  response.json({ success: true, data: { review: await completeManagerReview(actor(request), param(request, 'reviewId'), input) } });
};
