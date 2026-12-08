import jwt, { type JwtPayload } from 'jsonwebtoken';
import { randomUUID } from 'node:crypto';
import { env } from '../../config/env.js';
import { AppError } from '../../utils/app-error.js';

const issuer = 'workforce-management-api';
const audience = 'workforce-management-client';

export function issueAccessToken(userId: string, authVersion: number): string {
  return jwt.sign({ tokenType: 'access', authVersion }, env.JWT_ACCESS_SECRET, {
    algorithm: 'HS256', subject: userId, issuer, audience, expiresIn: '15m',
  });
}

export function issueRefreshToken(userId: string): { token: string; tokenId: string } {
  const tokenId = randomUUID();
  const token = jwt.sign({ tokenType: 'refresh' }, env.JWT_REFRESH_SECRET, {
    algorithm: 'HS256', subject: userId, issuer, audience, jwtid: tokenId, expiresIn: '7d',
  });
  return { token, tokenId };
}

function verify(token: string, secret: string): JwtPayload {
  try {
    const payload = jwt.verify(token, secret, { algorithms: ['HS256'], issuer, audience });
    if (typeof payload === 'string' || !payload.sub) throw new Error('Invalid claims');
    return payload;
  } catch {
    throw new AppError(401, 'INVALID_TOKEN', 'Your session is invalid or has expired.');
  }
}

export function verifyAccessToken(token: string): JwtPayload {
  const payload = verify(token, env.JWT_ACCESS_SECRET);
  if (payload.tokenType !== 'access') throw new AppError(401, 'INVALID_TOKEN', 'Invalid access token.');
  return payload;
}

export function verifyRefreshToken(token: string): JwtPayload {
  const payload = verify(token, env.JWT_REFRESH_SECRET);
  if (payload.tokenType !== 'refresh' || !payload.jti) {
    throw new AppError(401, 'INVALID_TOKEN', 'Invalid refresh token.');
  }
  return payload;
}
