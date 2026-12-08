import type { Request, RequestHandler } from 'express';
import { REFRESH_COOKIE, ACCESS_COOKIE, clearAuthCookies, setAuthCookies } from './auth.cookies.js';
import type { AuthenticatedRequest } from './auth.types.js';
import { loginSchema, passwordChangeCodeRequestSchema, changePasswordSchema, statusSchema } from './auth.schemas.js';
import { toPublicUser } from './auth.presenters.js';
import { User } from './user.model.js';
import { login, listSessions, revokeRefreshToken, revokeSession, rotateRefreshSession } from './session.service.js';
import { changePassword, requestPasswordChangeCode } from './password.service.js';
import { listAccounts, setAccountStatus } from './account.service.js';
import { AppError } from '../../utils/app-error.js';
import { getRouteParam } from '../../utils/route-param.js';

const auth = (request: Request) => (request as AuthenticatedRequest).auth;

export const loginController: RequestHandler = async (request, response) => {
  const input = loginSchema.parse(request.body);
  const result = await login(input.email, input.password, request);
  setAuthCookies(response, result.accessToken, result.refreshToken);
  response.json({ success: true, data: { user: result.user } });
};

export const refreshController: RequestHandler = async (request, response) => {
  const token = request.cookies?.[REFRESH_COOKIE];
  if (!token) throw new AppError(401, 'SESSION_EXPIRED', 'Your session has expired. Sign in again.');
  try {
    const result = await rotateRefreshSession(token, request);
    setAuthCookies(response, result.accessToken, result.refreshToken);
    response.json({ success: true, data: { user: result.user } });
  } catch (error) {
    clearAuthCookies(response);
    throw error;
  }
};

export const logoutController: RequestHandler = async (request, response) => {
  await revokeRefreshToken(request.cookies?.[REFRESH_COOKIE]);
  clearAuthCookies(response);
  response.json({ success: true, data: { message: 'Signed out.' } });
};

export const currentUserController: RequestHandler = async (request, response) => {
  const user = await User.findById(auth(request).userId);
  if (!user) throw new AppError(401, 'AUTH_REQUIRED', 'Sign in to continue.');
  response.json({ success: true, data: { user: toPublicUser(user) } });
};

export const sessionsController: RequestHandler = async (request, response) => {
  const data = await listSessions(auth(request).userId, request.cookies?.[REFRESH_COOKIE]);
  response.json({ success: true, data: { sessions: data } });
};

export const revokeSessionController: RequestHandler = async (request, response) => {
  await revokeSession(auth(request).userId, getRouteParam(request.params.sessionId));
  response.json({ success: true, data: { message: 'Session revoked.' } });
};

export const passwordChangeCodeController: RequestHandler = async (request, response) => {
  const input = passwordChangeCodeRequestSchema.parse(request.body);
  await requestPasswordChangeCode(auth(request).userId, input.currentPassword);
  response.json({ success: true, data: { message: 'Verification code sent to your registered email.' } });
};

export const changePasswordController: RequestHandler = async (request, response) => {
  const input = changePasswordSchema.parse(request.body);
  await changePassword(auth(request).userId, input.currentPassword, input.password, input.code);
  clearAuthCookies(response);
  response.json({ success: true, data: { message: 'Password changed. Sign in again.' } });
};

export const accountStatusController: RequestHandler = async (request, response) => {
  const input = statusSchema.parse(request.body);
  const actor = auth(request);
  const result = await setAccountStatus(
    { id: actor.userId, fullName: actor.fullName, role: actor.role },
    getRouteParam(request.params.userId), input.isActive,
  );
  response.json({ success: true, data: { user: result } });
};

export const accountsController: RequestHandler = async (request, response) => {
  const users = await listAccounts(auth(request).role);
  response.json({ success: true, data: { users } });
};
