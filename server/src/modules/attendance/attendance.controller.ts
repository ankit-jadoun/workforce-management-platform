import type { Request, RequestHandler } from 'express';
import type { AuthenticatedRequest } from '../auth/auth.types.js';
import { getRouteParam } from '../../utils/route-param.js';
import {
  absenceSchema, attendanceListSchema, correctionReviewSchema, correctionSchema,
} from './attendance.schemas.js';
import { listAttendance, listCorrectionRequests, monthlyAttendanceReport } from './attendance.query.js';
import { dateKeyAt } from './attendance.time.js';
import { checkIn, checkOut, markAbsences, requestCorrection, reviewCorrection } from './attendance.service.js';

const actor = (request: Request) => (request as AuthenticatedRequest).auth;

export const listAttendanceController: RequestHandler = async (request, response) => {
  const query = attendanceListSchema.parse(request.query);
  response.json({ success: true, data: await listAttendance(actor(request), query) });
};

export const myAttendanceController: RequestHandler = async (request, response) => {
  response.json({ success: true, data: await listAttendance(actor(request), { mine: true }) });
};

export const monthlyAttendanceController: RequestHandler = async (request, response) => {
  const query = attendanceListSchema.pick({ month: true }).parse(request.query);
  const month = query.month ?? dateKeyAt(new Date()).slice(0, 7);
  response.json({ success: true, data: { month, rows: await monthlyAttendanceReport(actor(request), month) } });
};

export const checkInController: RequestHandler = async (request, response) => {
  response.status(201).json({ success: true, data: await checkIn(actor(request)) });
};

export const checkOutController: RequestHandler = async (request, response) => {
  response.json({ success: true, data: await checkOut(actor(request)) });
};

export const markAbsencesController: RequestHandler = async (request, response) => {
  const { date } = absenceSchema.parse(request.body);
  response.json({ success: true, data: await markAbsences(actor(request), date) });
};

export const listCorrectionsController: RequestHandler = async (request, response) => {
  response.json({ success: true, data: { requests: await listCorrectionRequests(actor(request)) } });
};

export const createCorrectionController: RequestHandler = async (request, response) => {
  response.status(201).json({ success: true, data: await requestCorrection(actor(request), correctionSchema.parse(request.body)) });
};

export const reviewCorrectionController: RequestHandler = async (request, response) => {
  const input = correctionReviewSchema.parse(request.body);
  response.json({ success: true, data: await reviewCorrection(actor(request), getRouteParam(request.params.requestId), input.decision, input.reviewNote) });
};
