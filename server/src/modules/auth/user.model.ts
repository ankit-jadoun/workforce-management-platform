import mongoose, { model, Schema, type InferSchemaType } from 'mongoose';

export const userRoles = ['super_admin', 'hr_manager', 'team_manager', 'employee'] as const;
export type UserRole = (typeof userRoles)[number];

const userSchema = new Schema({
  fullName: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, required: true, trim: true, lowercase: true, unique: true },
  passwordHash: { type: String, select: false },
  role: { type: String, enum: userRoles, required: true, default: 'employee' },
  isActive: { type: Boolean, default: false },
  authVersion: { type: Number, default: 0 },
  emailVerifiedAt: { type: Date, default: null },
  invitationTokenHash: { type: String, select: false },
  invitationExpiresAt: { type: Date, select: false },
  verificationTokenHash: { type: String, select: false },
  verificationExpiresAt: { type: Date, select: false },
  passwordResetTokenHash: { type: String, select: false },
  passwordResetExpiresAt: { type: Date, select: false },
  passwordChangeCodeHash: { type: String, select: false },
  passwordChangeCodeExpiresAt: { type: Date, select: false },
  passwordChangeCodeAttempts: { type: Number, default: 0, select: false },
  passwordChangeCodeSentAt: { type: Date, select: false },
}, { timestamps: true });

export type UserRecord = InferSchemaType<typeof userSchema>;
export const User = mongoose.models.User ?? model('User', userSchema);
