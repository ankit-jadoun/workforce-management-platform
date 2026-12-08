import type { Response } from 'express';
import { env } from '../../config/env.js';

export const ACCESS_COOKIE = 'wm_access';
export const REFRESH_COOKIE = 'wm_refresh';

const accessOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: (env.NODE_ENV === 'production' ? 'none' : 'strict') as 'none' | 'strict',
  path: '/api',
};

const refreshOptions = {
  ...accessOptions,
  path: '/api/auth',
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

export function setAuthCookies(response: Response, access: string, refresh: string): void {
  response.cookie(ACCESS_COOKIE, access, { ...accessOptions, maxAge: 15 * 60 * 1000 });
  response.cookie(REFRESH_COOKIE, refresh, refreshOptions);
}

export function clearAuthCookies(response: Response): void {
  response.clearCookie(ACCESS_COOKIE, accessOptions);
  response.clearCookie(REFRESH_COOKIE, {
    httpOnly: refreshOptions.httpOnly,
    secure: refreshOptions.secure,
    sameSite: refreshOptions.sameSite,
    path: refreshOptions.path,
  });
}
