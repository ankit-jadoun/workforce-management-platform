import type { PublicUser } from './auth.types.js';
import type { User } from './user.model.js';

export function toPublicUser(user: InstanceType<typeof User>): PublicUser {
  return {
    id: String(user._id),
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    emailVerifiedAt: user.emailVerifiedAt ?? null,
  };
}
