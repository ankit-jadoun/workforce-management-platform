import { Types } from 'mongoose';
import { AppError } from '../../utils/app-error.js';
import { assertCanManageAccount } from './auth.policy.js';
import { revokeAllSessions } from './session.service.js';
import { User, type UserRole } from './user.model.js';
import { Employee } from '../employees/employee.model.js';
import { recordActivity, type ActivityPerson } from '../activity/activity.service.js';

export async function setAccountStatus(
  actor: ActivityPerson, targetId: string, isActive: boolean,
) {
  if (!Types.ObjectId.isValid(targetId)) throw new AppError(404, 'USER_NOT_FOUND', 'User not found.');
  const user = await User.findById(targetId).select('+passwordHash');
  if (!user) throw new AppError(404, 'USER_NOT_FOUND', 'User not found.');
  assertCanManageAccount(actor.role, user.role);
  if (isActive) {
    const employee = await Employee.findOne({ userId: targetId }).select('employmentStatus isDeleted').lean();
    if (employee && (employee.isDeleted || ['inactive', 'terminated'].includes(employee.employmentStatus))) {
      throw new AppError(409, 'EMPLOYMENT_INACTIVE', 'Restore and reactivate the employee profile before enabling this account.');
    }
  }

  if (actor.id === targetId && !isActive) {
    throw new AppError(400, 'SELF_DEACTIVATION', 'You cannot deactivate your own account.');
  }
  if (isActive && !user.passwordHash) {
    throw new AppError(400, 'INVITATION_PENDING', 'This account must accept its invitation before activation.');
  }
  if (!isActive && user.role === 'super_admin') {
    const activeAdmins = await User.countDocuments({ role: 'super_admin', isActive: true });
    if (activeAdmins <= 1) throw new AppError(409, 'LAST_ADMIN', 'The last active super admin cannot be deactivated.');
  }

  const previousStatus = user.isActive;
  user.isActive = isActive;
  user.authVersion += 1;
  await user.save();
  await revokeAllSessions(targetId);
  if (previousStatus !== isActive) {
    const subject = { id: String(user._id), fullName: user.fullName, role: user.role };
    await recordActivity(isActive ? 'account_activated' : 'account_deactivated', actor, subject);
  }
  return { id: String(user._id), isActive: user.isActive };
}

export async function listAccounts(actorRole: UserRole) {
  const filter = actorRole === 'hr_manager' ? { role: { $ne: 'super_admin' } } : {};
  const users = await User.find(filter).select('+passwordHash +invitationTokenHash +invitationExpiresAt')
    .sort({ createdAt: -1 }).lean();
  const now = new Date();
  return users.map((user) => {
    const legacyStatus = user.isActive || user.passwordHash ? 'accepted'
      : user.invitationTokenHash ? 'pending' : 'expired';
    let invitationStatus = user.invitationStatus ?? legacyStatus;
    if (invitationStatus === 'pending' && (!user.invitationTokenHash || !user.invitationExpiresAt || user.invitationExpiresAt <= now)) {
      invitationStatus = 'expired';
    }
    return {
    id: String(user._id),
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    invitationStatus,
    invitationExpiresAt: user.invitationExpiresAt?.toISOString() ?? null,
    createdAt: user.createdAt,
    };
  });
}
