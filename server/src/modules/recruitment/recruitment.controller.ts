import type { Request, RequestHandler } from 'express';
import type { AuthenticatedRequest } from '../auth/auth.types.js';
import { getRouteParam } from '../../utils/route-param.js';
import { getRecruitmentOverview } from './recruitment.query.js';
import { createApplication, createHiredEmployeeProfile, updateApplication } from './recruitment.applications.service.js';
import { createJobOpening, updateJobOpening } from './recruitment.jobs.service.js';
import { scheduleInterview, updateInterview } from './recruitment.interviews.service.js';
import { createApplicationSchema, createJobSchema, createInterviewSchema, hiredEmployeeProfileSchema, updateApplicationSchema, updateInterviewSchema, updateJobSchema } from './recruitment.schemas.js';

const actor = (request: Request) => (request as AuthenticatedRequest).auth;
const param = (request: Request, key: string) => getRouteParam(request.params[key]);

export const recruitmentOverviewController: RequestHandler = async (_request, response) => {
  response.json({ success: true, data: await getRecruitmentOverview() });
};
export const createJobController: RequestHandler = async (request, response) => {
  response.status(201).json({ success: true, data: { job: await createJobOpening(actor(request), createJobSchema.parse(request.body)) } });
};
export const updateJobController: RequestHandler = async (request, response) => {
  response.json({ success: true, data: { job: await updateJobOpening(actor(request), param(request, 'jobId'), updateJobSchema.parse(request.body)) } });
};
export const createApplicationController: RequestHandler = async (request, response) => {
  response.status(201).json({ success: true, data: { application: await createApplication(actor(request), createApplicationSchema.parse(request.body)) } });
};
export const updateApplicationController: RequestHandler = async (request, response) => {
  response.json({ success: true, data: { application: await updateApplication(actor(request), param(request, 'applicationId'), updateApplicationSchema.parse(request.body)) } });
};
export const createHiredEmployeeProfileController: RequestHandler = async (request, response) => {
  const employee = await createHiredEmployeeProfile(actor(request), param(request, 'applicationId'), hiredEmployeeProfileSchema.parse(request.body));
  response.status(201).json({ success: true, data: { employee } });
};
export const createInterviewController: RequestHandler = async (request, response) => {
  response.status(201).json({ success: true, data: { interview: await scheduleInterview(actor(request), param(request, 'applicationId'), createInterviewSchema.parse(request.body)) } });
};
export const updateInterviewController: RequestHandler = async (request, response) => {
  response.json({ success: true, data: { interview: await updateInterview(actor(request), param(request, 'interviewId'), updateInterviewSchema.parse(request.body)) } });
};
