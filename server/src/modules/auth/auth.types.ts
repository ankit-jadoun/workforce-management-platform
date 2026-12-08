import type { Request } from 'express';
import type { UserRole } from './user.model.js';

export type AuthContext = { userId: string; fullName: string; role: UserRole };

export type AuthenticatedRequest = Request & { auth: AuthContext };

export type PublicUser = {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  emailVerifiedAt: Date | null;
};
