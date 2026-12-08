import type { RequestHandler } from 'express';
import type { AuthenticatedRequest } from '../auth/auth.types.js';
import { getDashboard } from './dashboard.service.js';

export const dashboardController: RequestHandler = async (request, response) => {
  const actor = (request as AuthenticatedRequest).auth;
  const dashboard = await getDashboard(actor);
  response.json({ success: true, data: dashboard });
};
