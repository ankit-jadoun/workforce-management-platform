import bcrypt from 'bcryptjs';
import { Types } from 'mongoose';
import { sendActionLink } from '../../services/mailer.service.js';
import { AppError } from '../../utils/app-error.js';
import { assertCanInvite } from './auth.policy.js';
import { toPublicUser } from './auth.presenters.js';
import { createActionToken, hashToken } from './auth.tokens.js';
import { User, type UserRole } from './user.model.js';
import { recordActivity, type ActivityPerson } from '../activity/activity.service.js';
import { linkEmployeeAccount } from '../employees/employee.service.js';

const invitationLifetime = 24 * 60 * 60 * 1000;
const verificationLifetime = 24 * 60 * 60 * 1000;

export async function inviteUser(input: {
  fullName: string; email: string; role: UserRole;
}, actor: ActivityPerson) {
  assertCanInvite(actor.role, input.role);
  const token = createActionToken();
  const user = await User.create({
    ...input,
    isActive: false,
    invitationTokenHash: hashToken(token),
    invitationExpiresAt: new Date(Date.now() + invitationLifetime),
  });

  try {
    await sendActionLink({
      to: user.email, name: user.fullName, subject: 'Join your Workforce workspace',
      intro: 'You have been invited to join your organization workspace.',
      path: '/accept-invitation', token,
    });
  } catch (error) {
    await User.deleteOne({ _id: user._id });
    throw error;
  }
  await linkEmployeeAccount(String(user._id), user.email, user.role);
  await recordActivity('invited', actor, { id: String(user._id), fullName: user.fullName, role: user.role });
  return { user: toPublicUser(user), invitationExpiresAt: user.invitationExpiresAt };
}

export async function resendInvitation(userId: string, actor: ActivityPerson): Promise<void> {
  if (!Types.ObjectId.isValid(userId)) throw new AppError(404, 'USER_NOT_FOUND', 'User not found.');
  const user = await User.findById(userId).select('+passwordHash');
  if (!user || user.passwordHash || user.emailVerifiedAt) {
    throw new AppError(404, 'INVITATION_NOT_FOUND', 'Pending invitation not found.');
  }
  assertCanInvite(actor.role, user.role);

  const token = createActionToken();
  user.invitationTokenHash = hashToken(token);
  user.invitationExpiresAt = new Date(Date.now() + invitationLifetime);
  await user.save();
  await sendActionLink({
    to: user.email, name: user.fullName, subject: 'Your Workforce invitation',
    intro: 'Use this secure link to join your organization workspace.',
    path: '/accept-invitation', token,
  });
  await recordActivity('invited', actor, { id: String(user._id), fullName: user.fullName, role: user.role });
}

export async function acceptInvitation(token: string, newPassword: string): Promise<void> {
  const user = await User.findOne({
    invitationTokenHash: hashToken(token), invitationExpiresAt: { $gt: new Date() },
  }).select('+invitationTokenHash +invitationExpiresAt');
  if (!user) throw new AppError(400, 'INVITATION_INVALID', 'This invitation is invalid or has expired.');

  const verificationToken = createActionToken();
  user.passwordHash = await bcrypt.hash(newPassword, 12);
  user.invitationTokenHash = undefined;
  user.invitationExpiresAt = undefined;
  user.verificationTokenHash = hashToken(verificationToken);
  user.verificationExpiresAt = new Date(Date.now() + verificationLifetime);
  await user.save();
  await linkEmployeeAccount(String(user._id), user.email, user.role);

  const member = { id: String(user._id), fullName: user.fullName, role: user.role };
  await recordActivity('invitation_accepted', member, member);

  await sendActionLink({
    to: user.email, name: user.fullName, subject: 'Verify your Workforce email',
    intro: 'Confirm your email address to activate your account.',
    path: '/verify-email', token: verificationToken,
  });
}

export async function verifyEmail(token: string): Promise<void> {
  const user = await User.findOne({
    verificationTokenHash: hashToken(token), verificationExpiresAt: { $gt: new Date() },
  }).select('+verificationTokenHash +verificationExpiresAt');
  if (!user) throw new AppError(400, 'VERIFICATION_INVALID', 'This verification link is invalid or has expired.');

  user.emailVerifiedAt = new Date();
  user.isActive = true;
  user.verificationTokenHash = undefined;
  user.verificationExpiresAt = undefined;
  await user.save();
  const member = { id: String(user._id), fullName: user.fullName, role: user.role };
  await recordActivity('email_verified', member, member);
}

export async function resendVerification(email: string): Promise<void> {
  const user = await User.findOne({ email, isActive: false, emailVerifiedAt: null })
    .select('+passwordHash');
  if (!user?.passwordHash) return;

  const token = createActionToken();
  user.verificationTokenHash = hashToken(token);
  user.verificationExpiresAt = new Date(Date.now() + verificationLifetime);
  await user.save();
  await sendActionLink({
    to: user.email, name: user.fullName, subject: 'Verify your Workforce email',
    intro: 'Confirm your email address to activate your account.',
    path: '/verify-email', token,
  });
}
