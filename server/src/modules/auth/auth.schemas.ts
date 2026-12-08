import { z } from 'zod';
import { userRoles } from './user.model.js';

const email = z.email().max(254).transform((value) => value.trim().toLowerCase());
const passwordInput = z.string().min(1).max(128).refine(
  (value) => Buffer.byteLength(value, 'utf8') <= 72,
  'Password must be 72 UTF-8 bytes or fewer.',
);
export const password = z.string().min(12).max(128).refine(
  (value) => Buffer.byteLength(value, 'utf8') <= 72,
  'Password must be 72 UTF-8 bytes or fewer.',
);

export const loginSchema = z.object({ email, password: passwordInput });
export const inviteSchema = z.object({
  fullName: z.string().trim().min(2).max(80),
  email,
  role: z.enum(userRoles),
});
export const acceptInvitationSchema = z.object({ token: z.string().min(40).max(200), password });
export const tokenSchema = z.object({ token: z.string().min(40).max(200) });
export const emailSchema = z.object({ email });
export const resetPasswordSchema = z.object({ token: z.string().min(40).max(200), password });
export const passwordChangeCodeRequestSchema = z.object({ currentPassword: passwordInput });
export const changePasswordSchema = z.object({
  currentPassword: passwordInput,
  password,
  code: z.string().regex(/^\d{6}$/),
});
export const statusSchema = z.object({ isActive: z.boolean() });
