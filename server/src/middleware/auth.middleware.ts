import type { RequestHandler } from 'express';
import { ACCESS_COOKIE } from '../modules/auth/auth.cookies.js';
import type { AuthenticatedRequest } from '../modules/auth/auth.types.js';
import { verifyAccessToken } from '../modules/auth/auth.jwt.js';
import { User } from '../modules/auth/user.model.js';
import { AppError } from '../utils/app-error.js';
import { env } from '../config/env.js';

export const authenticate: RequestHandler = async (request, _response, next) => {
  const token = request.cookies?.[ACCESS_COOKIE];
  if (!token) return next(new AppError(401, 'AUTH_REQUIRED', 'Sign in to continue.'));

  try {
    const payload = verifyAccessToken(token);
    const user = await User.findById(payload.sub).select('fullName role isActive emailVerifiedAt authVersion');
    if (!user || !user.isActive || !user.emailVerifiedAt) {
      throw new AppError(401, 'AUTH_REQUIRED', 'Your account is not active.');
    }
    if (payload.authVersion !== user.authVersion) {
      throw new AppError(401, 'SESSION_REVOKED', 'Your session has expired. Sign in again.');
    }

    (request as AuthenticatedRequest).auth = {
      userId: String(user._id), fullName: user.fullName, role: user.role,
    };
    next();
  } catch (error) {
    next(error);
  }
};

export function authorize(...roles: string[]): RequestHandler {
  return (request, _response, next) => {
    const role = (request as AuthenticatedRequest).auth?.role;
    if (!role || !roles.includes(role)) {
      return next(new AppError(403, 'FORBIDDEN', 'You do not have permission to do this.'));
    }
    next();
  };
}

export const requireSameOrigin: RequestHandler = (request, _response, next) => {
  const origin = request.get('origin');
  if (origin && origin !== env.CLIENT_ORIGIN) {
    return next(new AppError(403, 'INVALID_ORIGIN', 'This request origin is not allowed.'));
  }
  next();
};
