import bcrypt from 'bcryptjs';
import { Types } from 'mongoose';
import { env } from '../../config/env.js';
import { AppError } from '../../utils/app-error.js';
import { assertCanInvite } from './auth.policy.js';
import { toPublicUser } from './auth.presenters.js';
import { createActionToken, hashToken } from './auth.tokens.js';
import { User, type UserRole } from './user.model.js';
import { recordActivity, type ActivityPerson } from '../activity/activity.service.js';
import { linkEmployeeAccount } from '../employees/employee.service.js';
import { Department } from '../departments/department.model.js';

const invitationLifetime = 24 * 60 * 60 * 1000;
const invalidInvitation = () => new AppError(400, 'INVITATION_INVALID', 'This invitation is invalid, expired, or already used.');

function invitationUrl(token: string) {
  const url = new URL('/accept-invitation', env.CLIENT_ORIGIN);
  url.searchParams.set('token', token);
  return url.toString();
}

async function validateDepartment(role: UserRole, departmentId?: string) {
  if (!departmentId) return undefined;
  if (!['employee', 'team_manager'].includes(role)) {
    throw new AppError(400, 'DEPARTMENT_NOT_APPLICABLE', 'A department can only be assigned to employee or team manager invitations.');
  }
  const department = await Department.findOne({ _id: departmentId, isActive: true, isDeleted: false }).select('_id');
  if (!department) throw new AppError(400, 'DEPARTMENT_INVALID', 'Choose an active department.');
  return department._id;
}

function isDuplicateEmail(error: unknown) {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 11000;
}

export async function inviteUser(input: {
  fullName: string; email: string; role: UserRole; departmentId?: string;
}, actor: ActivityPerson) {
  assertCanInvite(actor.role, input.role);
  const departmentId = await validateDepartment(input.role, input.departmentId);
  if (await User.exists({ email: input.email })) {
    throw new AppError(409, 'EMAIL_IN_USE', 'An account already uses this email address.');
  }

  const token = createActionToken();
  const expiresAt = new Date(Date.now() + invitationLifetime);
  let user: InstanceType<typeof User>;
  try {
    user = await User.create({
      fullName: input.fullName, email: input.email, role: input.role,
      isActive: false, invitationStatus: 'pending', invitationDepartmentId: departmentId,
      invitationTokenHash: hashToken(token), invitationExpiresAt: expiresAt,
    });
  } catch (error) {
    if (isDuplicateEmail(error)) throw new AppError(409, 'EMAIL_IN_USE', 'An account already uses this email address.');
    throw error;
  }

  try {
    await linkEmployeeAccount(String(user._id), user.email, user.role);
  } catch (error) {
    await User.deleteOne({ _id: user._id });
    throw error;
  }
  await recordActivity('invited', actor, { id: String(user._id), fullName: user.fullName, role: user.role });
  return {
    user: toPublicUser(user), invitationLink: invitationUrl(token), invitationExpiresAt: expiresAt,
  };
}

export async function generateInvitationLink(userId: string, actor: ActivityPerson) {
  if (!Types.ObjectId.isValid(userId)) throw new AppError(404, 'USER_NOT_FOUND', 'User not found.');
  const user = await User.findById(userId).select('+passwordHash');
  if (!user) throw new AppError(404, 'INVITATION_NOT_FOUND', 'Invitation not found.');
  assertCanInvite(actor.role, user.role);
  if (user.passwordHash || user.isActive || user.invitationStatus === 'accepted') {
    throw new AppError(409, 'INVITATION_ACCEPTED', 'This account has already accepted its invitation.');
  }

  const token = createActionToken();
  user.isActive = false;
  user.invitationStatus = 'pending';
  user.invitationTokenHash = hashToken(token);
  user.invitationExpiresAt = new Date(Date.now() + invitationLifetime);
  await user.save();
  await recordActivity('invited', actor, { id: String(user._id), fullName: user.fullName, role: user.role });
  return { invitationLink: invitationUrl(token), invitationExpiresAt: user.invitationExpiresAt };
}

export async function revokeInvitation(userId: string, actor: ActivityPerson): Promise<void> {
  if (!Types.ObjectId.isValid(userId)) throw new AppError(404, 'USER_NOT_FOUND', 'User not found.');
  const user = await User.findById(userId).select('+passwordHash');
  if (!user || user.passwordHash || user.isActive || user.invitationStatus === 'accepted') {
    throw new AppError(404, 'INVITATION_NOT_FOUND', 'Pending invitation not found.');
  }
  assertCanInvite(actor.role, user.role);
  user.invitationStatus = 'revoked';
  user.invitationTokenHash = undefined;
  user.invitationExpiresAt = undefined;
  user.invitationDepartmentId = undefined;
  await user.save();
  await recordActivity('invitation_revoked', actor, { id: String(user._id), fullName: user.fullName, role: user.role });
}

export async function acceptInvitation(token: string, email: string, newPassword: string): Promise<void> {
  const lookup = {
    invitationTokenHash: hashToken(token), invitationExpiresAt: { $gt: new Date() }, isActive: false,
    $or: [{ invitationStatus: 'pending' }, { invitationStatus: { $exists: false } }],
  };
  const pending = await User.findOne(lookup).select('+invitationTokenHash +invitationExpiresAt');
  if (!pending) throw invalidInvitation();
  if (pending.email !== email) {
    throw new AppError(400, 'INVITATION_EMAIL_MISMATCH', 'Enter the email address this invitation was created for.');
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);
  const user = await User.findOneAndUpdate(
    { ...lookup, _id: pending._id, email },
    { $set: { passwordHash, isActive: true, invitationStatus: 'accepted' }, $unset: { invitationTokenHash: 1, invitationExpiresAt: 1 } },
    { returnDocument: 'after' },
  );
  if (!user) throw invalidInvitation();

  await linkEmployeeAccount(String(user._id), user.email, user.role);
  const member = { id: String(user._id), fullName: user.fullName, role: user.role };
  await recordActivity('invitation_accepted', member, member);
}
