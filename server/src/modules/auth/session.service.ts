import bcrypt from 'bcryptjs';
import type { Request } from 'express';
import { Types } from 'mongoose';
import { AppError } from '../../utils/app-error.js';
import { hashToken } from './auth.tokens.js';
import { issueAccessToken, issueRefreshToken, verifyRefreshToken } from './auth.jwt.js';
import { RefreshSession } from './refresh-session.model.js';
import { toPublicUser } from './auth.presenters.js';
import { User } from './user.model.js';
import { recordActivity } from '../activity/activity.service.js';

const refreshLifetimeMs = 7 * 24 * 60 * 60 * 1000;
const sessionLifetime = () => new Date(Date.now() + refreshLifetimeMs);
const device = (request: Request) => ({ userAgent: request.get('user-agent')?.slice(0, 500) ?? '' });
const timingHash = bcrypt.hash('workforce-invalid-login-timing-only', 12);

async function createSession(user: InstanceType<typeof User>, request: Request) {
  const refresh = issueRefreshToken(String(user._id));
  await RefreshSession.create({
    userId: user._id,
    tokenHash: hashToken(refresh.tokenId),
    userAgent: device(request).userAgent,
    expiresAt: sessionLifetime(),
  });
  return { accessToken: issueAccessToken(String(user._id), user.authVersion), refreshToken: refresh.token };
}

export async function login(email: string, password: string, request: Request) {
  const user = await User.findOne({ email }).select('+passwordHash');
  const passwordMatches = await bcrypt.compare(password, user?.passwordHash ?? await timingHash);

  if (!user || !passwordMatches || !user.isActive || !user.emailVerifiedAt) {
    throw new AppError(401, 'SIGN_IN_FAILED', 'Unable to sign in. Check your details and account status.');
  }

  const session = await createSession(user, request);
  await recordActivity('signed_in', { id: String(user._id), fullName: user.fullName, role: user.role });
  return { ...session, user: toPublicUser(user) };
}

export async function rotateRefreshSession(token: string, request: Request) {
  const claims = verifyRefreshToken(token);
  const previousHash = hashToken(claims.jti!);
  const session = await RefreshSession.findOne({
    userId: claims.sub,
    tokenHash: previousHash,
    revokedAt: null,
    expiresAt: { $gt: new Date() },
  });
  const user = await User.findById(claims.sub);
  if (!session || !user?.isActive || !user.emailVerifiedAt) {
    throw new AppError(401, 'SESSION_EXPIRED', 'Your session has expired. Sign in again.');
  }

  const next = issueRefreshToken(String(user._id));
  const rotated = await RefreshSession.findOneAndUpdate(
    { _id: session._id, tokenHash: previousHash, revokedAt: null },
    { $set: { tokenHash: hashToken(next.tokenId), expiresAt: sessionLifetime(), lastUsedAt: new Date(), ...device(request) } },
    { new: true },
  );
  if (!rotated) throw new AppError(401, 'SESSION_REPLAYED', 'Your session has expired. Sign in again.');

  return {
    accessToken: issueAccessToken(String(user._id), user.authVersion),
    refreshToken: next.token,
    user: toPublicUser(user),
  };
}

export async function revokeRefreshToken(token?: string): Promise<void> {
  if (!token) return;
  try {
    const claims = verifyRefreshToken(token);
    await RefreshSession.updateOne(
      { tokenHash: hashToken(claims.jti!), revokedAt: null },
      { $set: { revokedAt: new Date() } },
    );
  } catch {
    return;
  }
}

export async function listSessions(userId: string, currentRefreshToken?: string) {
  let currentHash: string | undefined;
  if (currentRefreshToken) {
    try { currentHash = hashToken(verifyRefreshToken(currentRefreshToken).jti!); } catch { currentHash = undefined; }
  }
  const sessions = await RefreshSession.find({ userId, revokedAt: null, expiresAt: { $gt: new Date() } })
    .select('+tokenHash').sort({ lastUsedAt: -1 }).lean();
  return sessions.map((session) => ({
    id: String(session._id),
    device: session.userAgent || 'Unknown device',
    createdAt: session.createdAt,
    lastUsedAt: session.lastUsedAt,
    expiresAt: session.expiresAt,
    current: session.tokenHash === currentHash,
  }));
}

export async function revokeSession(userId: string, sessionId: string): Promise<void> {
  if (!Types.ObjectId.isValid(sessionId)) throw new AppError(404, 'SESSION_NOT_FOUND', 'Session not found.');
  const result = await RefreshSession.updateOne(
    { _id: sessionId, userId, revokedAt: null },
    { $set: { revokedAt: new Date() } },
  );
  if (!result.modifiedCount) throw new AppError(404, 'SESSION_NOT_FOUND', 'Session not found.');
}

export async function revokeAllSessions(userId: string): Promise<void> {
  await RefreshSession.updateMany({ userId, revokedAt: null }, { $set: { revokedAt: new Date() } });
}
