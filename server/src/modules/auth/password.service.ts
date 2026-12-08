import { randomInt } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { sendActionLink, sendPasswordChangeCode } from '../../services/mailer.service.js';
import { AppError } from '../../utils/app-error.js';
import { hashToken, createActionToken } from './auth.tokens.js';
import { revokeAllSessions } from './session.service.js';
import { User } from './user.model.js';

const resetLifetime = 60 * 60 * 1000;
const passwordCodeLifetime = 10 * 60 * 1000;
const passwordCodeCooldown = 60 * 1000;
const maxPasswordCodeAttempts = 5;
const genericResetMessage = 'If an active account matches that email, a reset link will be sent.';

export async function requestPasswordReset(email: string): Promise<string> {
  const user = await User.findOne({ email, isActive: true, emailVerifiedAt: { $ne: null } });
  if (!user) return genericResetMessage;

  const token = createActionToken();
  user.passwordResetTokenHash = hashToken(token);
  user.passwordResetExpiresAt = new Date(Date.now() + resetLifetime);
  await user.save();
  await sendActionLink({
    to: user.email, name: user.fullName, subject: 'Reset your Workforce password',
    intro: 'Use this one-time link to choose a new password.',
    path: '/reset-password', token,
  });
  return genericResetMessage;
}

export async function resetPassword(token: string, newPassword: string): Promise<void> {
  const user = await User.findOne({
    passwordResetTokenHash: hashToken(token), passwordResetExpiresAt: { $gt: new Date() },
  }).select('+passwordResetTokenHash +passwordResetExpiresAt');
  if (!user) throw new AppError(400, 'RESET_INVALID', 'This reset link is invalid or has expired.');

  user.passwordHash = await bcrypt.hash(newPassword, 12);
  user.passwordResetTokenHash = undefined;
  user.passwordResetExpiresAt = undefined;
  user.passwordChangeCodeHash = undefined;
  user.passwordChangeCodeExpiresAt = undefined;
  user.passwordChangeCodeAttempts = 0;
  user.passwordChangeCodeSentAt = undefined;
  user.authVersion += 1;
  await user.save();
  await revokeAllSessions(String(user._id));
}

export async function requestPasswordChangeCode(userId: string, currentPassword: string): Promise<void> {
  const user = await User.findById(userId).select(
    '+passwordHash +passwordChangeCodeHash +passwordChangeCodeExpiresAt +passwordChangeCodeAttempts +passwordChangeCodeSentAt',
  );
  if (!user?.passwordHash || !user.emailVerifiedAt) {
    throw new AppError(401, 'AUTH_REQUIRED', 'Sign in with a verified account to continue.');
  }
  if (!(await bcrypt.compare(currentPassword, user.passwordHash))) {
    throw new AppError(400, 'CURRENT_PASSWORD_INVALID', 'Current password is incorrect.');
  }
  if (user.passwordChangeCodeSentAt && Date.now() - user.passwordChangeCodeSentAt.getTime() < passwordCodeCooldown) {
    throw new AppError(429, 'PASSWORD_CODE_COOLDOWN', 'Wait one minute before requesting another code.');
  }

  const code = String(randomInt(100000, 1000000));
  user.passwordChangeCodeHash = await bcrypt.hash(code, 10);
  user.passwordChangeCodeExpiresAt = new Date(Date.now() + passwordCodeLifetime);
  user.passwordChangeCodeAttempts = 0;
  user.passwordChangeCodeSentAt = new Date();
  await user.save();

  try {
    await sendPasswordChangeCode({ to: user.email, name: user.fullName, code });
  } catch (error) {
    user.passwordChangeCodeHash = undefined;
    user.passwordChangeCodeExpiresAt = undefined;
    user.passwordChangeCodeAttempts = 0;
    user.passwordChangeCodeSentAt = undefined;
    await user.save();
    throw error;
  }
}

export async function changePassword(
  userId: string, currentPassword: string, newPassword: string, code: string,
): Promise<void> {
  const user = await User.findById(userId).select(
    '+passwordHash +passwordChangeCodeHash +passwordChangeCodeExpiresAt +passwordChangeCodeAttempts +passwordChangeCodeSentAt',
  );
  if (!user?.passwordHash || !(await bcrypt.compare(currentPassword, user.passwordHash))) {
    throw new AppError(400, 'CURRENT_PASSWORD_INVALID', 'Current password is incorrect.');
  }
  if (currentPassword === newPassword) {
    throw new AppError(400, 'PASSWORD_UNCHANGED', 'Choose a password different from your current password.');
  }
  if (!user.passwordChangeCodeHash || !user.passwordChangeCodeExpiresAt ||
      user.passwordChangeCodeExpiresAt.getTime() <= Date.now() ||
      (user.passwordChangeCodeAttempts ?? 0) >= maxPasswordCodeAttempts) {
    throw new AppError(400, 'PASSWORD_CODE_INVALID', 'The verification code is invalid or expired. Request a new code.');
  }

  const matches = await bcrypt.compare(code, user.passwordChangeCodeHash);
  if (!matches) {
    user.passwordChangeCodeAttempts = (user.passwordChangeCodeAttempts ?? 0) + 1;
    if (user.passwordChangeCodeAttempts >= maxPasswordCodeAttempts) {
      user.passwordChangeCodeHash = undefined;
      user.passwordChangeCodeExpiresAt = undefined;
    }
    await user.save();
    throw new AppError(400, 'PASSWORD_CODE_INVALID', 'The verification code is incorrect or expired.');
  }

  user.passwordHash = await bcrypt.hash(newPassword, 12);
  user.passwordChangeCodeHash = undefined;
  user.passwordChangeCodeExpiresAt = undefined;
  user.passwordChangeCodeAttempts = 0;
  user.passwordChangeCodeSentAt = undefined;
  user.authVersion += 1;
  await user.save();
  await revokeAllSessions(userId);
}
