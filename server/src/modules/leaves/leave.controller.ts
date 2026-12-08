import type { RequestHandler } from 'express';
import type { AuthenticatedRequest } from '../auth/auth.types.js';
import { getRouteParam } from '../../utils/route-param.js';
import { leaveBalanceSchema, leaveMonthSchema, leaveRequestSchema, leaveReviewSchema, leaveYearSchema } from './leave.schemas.js';
import { leaveCalendar, listLeaveBalances, listLeaveRequests } from './leave.query.js';
import { cancelLeaveRequest, createLeaveRequest, reviewLeaveRequest, updateLeaveBalance } from './leave.service.js';
import { dateKeyAt } from '../attendance/attendance.time.js';

const actor = (request: Parameters<RequestHandler>[0]) => (request as AuthenticatedRequest).auth;

export const listLeaveRequestsController: RequestHandler = async (request, response) => {
  response.json({ success: true, data: { requests: await listLeaveRequests(actor(request)), today: dateKeyAt(new Date()) } });
};

export const createLeaveRequestController: RequestHandler = async (request, response) => {
  response.status(201).json({ success: true, data: await createLeaveRequest(actor(request), leaveRequestSchema.parse(request.body)) });
};

export const cancelLeaveRequestController: RequestHandler = async (request, response) => {
  response.json({ success: true, data: await cancelLeaveRequest(actor(request), getRouteParam(request.params.requestId)) });
};

export const reviewLeaveRequestController: RequestHandler = async (request, response) => {
  const input = leaveReviewSchema.parse(request.body);
  response.json({ success: true, data: await reviewLeaveRequest(actor(request), getRouteParam(request.params.requestId), input.decision, input.reviewNote) });
};

export const listLeaveBalancesController: RequestHandler = async (request, response) => {
  const selectedYear = leaveYearSchema.parse(request.query.year ?? dateKeyAt(new Date()).slice(0, 4));
  response.json({ success: true, data: { year: selectedYear, balances: await listLeaveBalances(actor(request), selectedYear) } });
};

export const updateLeaveBalanceController: RequestHandler = async (request, response) => {
  const input = leaveBalanceSchema.parse(request.body);
  response.json({ success: true, data: await updateLeaveBalance(actor(request), getRouteParam(request.params.employeeId), input) });
};

export const leaveCalendarController: RequestHandler = async (request, response) => {
  const parsed = leaveMonthSchema.parse(request.query);
  const month = parsed.month ?? dateKeyAt(new Date()).slice(0, 7);
  response.json({ success: true, data: { month, events: await leaveCalendar(actor(request), month) } });
};
