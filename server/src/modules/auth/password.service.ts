import bcrypt from 'bcryptjs';
import { AppError } from '../../utils/app-error.js';
import { revokeAllSessions } from './session.service.js';
import { User } from './user.model.js';
import { isPublicDemoAccount } from './public-demo-account-policy.js';

export async function changePassword(userId: string, currentPassword: string, newPassword: string): Promise<void> {
  const user = await User.findById(userId).select('+passwordHash');
  if (user && isPublicDemoAccount(user.email)) {
    throw new AppError(403, 'DEMO_PASSWORD_LOCKED', 'Passwords for public demo accounts cannot be changed.');
  }
  if (!user?.passwordHash || !user.isActive || !(await bcrypt.compare(currentPassword, user.passwordHash))) {
    throw new AppError(400, 'CURRENT_PASSWORD_INVALID', 'Current password is incorrect.');
  }
  if (await bcrypt.compare(newPassword, user.passwordHash)) {
    throw new AppError(400, 'PASSWORD_UNCHANGED', 'Choose a password different from your current password.');
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);
  const result = await User.updateOne(
    { _id: user._id, passwordHash: user.passwordHash, authVersion: user.authVersion },
    { $set: { passwordHash }, $inc: { authVersion: 1 } },
  );
  if (!result.modifiedCount) throw new AppError(409, 'PASSWORD_CHANGED', 'Your password changed elsewhere. Sign in and try again.');
  await revokeAllSessions(userId);
}
