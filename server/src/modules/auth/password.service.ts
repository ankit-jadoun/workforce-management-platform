import bcrypt from 'bcryptjs';
import { env } from '../../config/env.js';
import { sendActionLink } from '../../services/mailer.service.js';
import { AppError } from '../../utils/app-error.js';
import { hashToken, createActionToken } from './auth.tokens.js';
import { revokeAllSessions } from './session.service.js';
import { User } from './user.model.js';

const resetLifetime = 60 * 60 * 1000;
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
  user.authVersion += 1;
  await user.save();
  await revokeAllSessions(String(user._id));
}

export async function changePassword(
  userId: string, currentPassword: string, newPassword: string,
): Promise<void> {
  const user = await User.findById(userId).select('+passwordHash');
  if (!user?.passwordHash || !(await bcrypt.compare(currentPassword, user.passwordHash))) {
    throw new AppError(400, 'CURRENT_PASSWORD_INVALID', 'Current password is incorrect.');
  }

  user.passwordHash = await bcrypt.hash(newPassword, 12);
  user.authVersion += 1;
  await user.save();
  await revokeAllSessions(userId);
}
