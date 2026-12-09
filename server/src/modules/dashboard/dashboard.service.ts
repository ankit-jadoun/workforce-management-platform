import { Types } from 'mongoose';
import { ActivityEvent } from '../activity/activity.model.js';
import { RefreshSession } from '../auth/refresh-session.model.js';
import { User, userRoles, type UserRole } from '../auth/user.model.js';
import { Employee } from '../employees/employee.model.js';
import type { AuthContext } from '../auth/auth.types.js';
import { AppError } from '../../utils/app-error.js';

function activityScope(actor: AuthContext) {
  if (actor.role === 'super_admin') return {};
  if (actor.role === 'hr_manager') {
    return { actorRole: { $ne: 'super_admin' }, subjectRole: { $ne: 'super_admin' } };
  }
  return { $or: [{ actorId: actor.userId }, { subjectId: actor.userId }] };
}

function userScope(role: UserRole) {
  return role === 'hr_manager' ? { role: { $ne: 'super_admin' } } : {};
}

async function organizationStats(role: UserRole) {
  const scope = userScope(role);
  const now = new Date();
  const invitedScope = { ...scope, invitationTokenHash: { $exists: true }, invitationExpiresAt: { $gt: now }, $or: [
    { invitationStatus: 'pending' }, { invitationStatus: { $exists: false } },
  ] };
  const acceptedScope = { ...scope, $or: [
    { invitationStatus: 'accepted' },
    { invitationStatus: { $exists: false }, passwordHash: { $exists: true } },
  ] };
  const [total, active, accepted, invited] = await Promise.all([
    User.countDocuments(scope),
    User.countDocuments({ ...scope, isActive: true }),
    User.countDocuments(acceptedScope),
    User.countDocuments(invitedScope),
  ]);
  return { total, active, accepted, invited };
}

async function roleBreakdown(role: UserRole) {
  const rows = await User.aggregate<{ _id: UserRole; count: number }>([
    { $match: userScope(role) }, { $group: { _id: '$role', count: { $sum: 1 } } },
  ]);
  return userRoles.map((item) => ({ role: item, count: rows.find((row) => row._id === item)?.count ?? 0 }))
    .filter((item) => role !== 'hr_manager' || item.role !== 'super_admin');
}

async function activityTrend(scope: ReturnType<typeof activityScope>) {
  const now = new Date();
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 6));
  const records = await ActivityEvent.find({ ...scope, createdAt: { $gte: start } }).select('createdAt').lean();
  const counts = new Map<string, number>();
  for (const record of records) {
    const key = new Date(record.createdAt).toISOString().slice(0, 10);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(start.getTime() + index * 86_400_000);
    const key = day.toISOString().slice(0, 10);
    return { date: key, label: day.toLocaleDateString('en', { weekday: 'short', timeZone: 'UTC' }), count: counts.get(key) ?? 0 };
  });
}

async function recentActivity(scope: ReturnType<typeof activityScope>) {
  const rows = await ActivityEvent.find(scope).sort({ createdAt: -1 }).limit(8).lean();
  return rows.map((item) => ({
    id: String(item._id), type: item.type, actorName: item.actorName,
    subjectName: item.subjectName ?? null, createdAt: item.createdAt,
  }));
}

async function assignedTeamSize(actor: AuthContext) {
  if (actor.role !== 'team_manager') return null;
  const manager = await Employee.findOne({ userId: actor.userId, isDeleted: false }).select('_id').lean();
  if (!manager) return 0;
  return Employee.countDocuments({
    reportingManagerId: manager._id, isDeleted: false,
    employmentStatus: { $nin: ['inactive', 'terminated'] },
  });
}

export async function getDashboard(actor: AuthContext) {
  const currentUser = await User.findById(actor.userId).select('fullName email role isActive invitationStatus createdAt');
  if (!currentUser) throw new AppError(401, 'AUTH_REQUIRED', 'Sign in to continue.');

  const globalView = actor.role === 'super_admin' || actor.role === 'hr_manager';
  const scope = activityScope(actor);
  const sessions = await RefreshSession.countDocuments({ userId: actor.userId, revokedAt: null, expiresAt: { $gt: new Date() } });
  const [stats, roles, trend, activities, teamAssigned] = await Promise.all([
    globalView ? organizationStats(actor.role) : Promise.resolve(null),
    globalView ? roleBreakdown(actor.role) : Promise.resolve([]),
    activityTrend(scope), recentActivity(scope), assignedTeamSize(actor),
  ]);

  return {
    user: { fullName: currentUser.fullName, role: currentUser.role, email: currentUser.email, createdAt: currentUser.createdAt },
    stats: globalView ? stats : {
      total: actor.role === 'team_manager' ? 0 : 1,
      active: currentUser.isActive ? 1 : 0,
      accepted: currentUser.invitationStatus === 'accepted' ? 1 : 0,
      invited: 0,
    },
    teamAssigned,
    roles,
    sessions,
    globalView,
    trend,
    activities,
  };
}
