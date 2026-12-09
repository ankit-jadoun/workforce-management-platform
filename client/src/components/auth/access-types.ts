import type { AuthRole, AuthUser } from '@/services/auth-api';

export type InvitationStatus = 'pending' | 'accepted' | 'expired' | 'revoked';
export type Account = AuthUser & {
  invitationStatus: InvitationStatus;
  invitationExpiresAt: string | null;
  createdAt: string;
};
export type InvitationInput = { fullName: string; email: string; role: AuthRole; departmentId?: string };

export const roleLabels: Record<AuthRole, string> = {
  super_admin: 'Super Admin', hr_manager: 'HR Manager',
  team_manager: 'Team Manager', employee: 'Employee',
};

export const invitationStatusLabels: Record<InvitationStatus, string> = {
  pending: 'Pending', accepted: 'Verified', expired: 'Expired', revoked: 'Revoked',
};
