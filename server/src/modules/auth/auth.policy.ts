import { AppError } from '../../utils/app-error.js';
import type { UserRole } from './user.model.js';

const invitationRoles: Record<UserRole, readonly UserRole[]> = {
  super_admin: ['super_admin', 'hr_manager', 'team_manager', 'employee'],
  hr_manager: ['team_manager', 'employee'],
  team_manager: [],
  employee: [],
};

export function assertCanInvite(actorRole: UserRole, targetRole: UserRole): void {
  if (!invitationRoles[actorRole].includes(targetRole)) {
    throw new AppError(403, 'ROLE_NOT_ALLOWED', 'You cannot invite a user with that role.');
  }
}

export function assertCanManageAccount(actorRole: UserRole, targetRole: UserRole): void {
  if (actorRole === 'super_admin') return;
  if (actorRole === 'hr_manager' && targetRole !== 'super_admin') return;
  throw new AppError(403, 'FORBIDDEN', 'You cannot manage this account.');
}
