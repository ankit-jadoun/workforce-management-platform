import mongoose, { model, Schema, type InferSchemaType } from 'mongoose';

export const userRoles = ['super_admin', 'hr_manager', 'team_manager', 'employee'] as const;
export type UserRole = (typeof userRoles)[number];
export const invitationStatuses = ['pending', 'accepted', 'expired', 'revoked'] as const;
export type InvitationStatus = (typeof invitationStatuses)[number];

const userSchema = new Schema({
  fullName: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, required: true, trim: true, lowercase: true, unique: true },
  passwordHash: { type: String, select: false },
  role: { type: String, enum: userRoles, required: true, default: 'employee' },
  isActive: { type: Boolean, default: false },
  authVersion: { type: Number, default: 0 },
  invitationStatus: { type: String, enum: invitationStatuses, default: 'accepted' },
  invitationDepartmentId: { type: Schema.Types.ObjectId, ref: 'Department', select: false },
  invitationTokenHash: { type: String, select: false },
  invitationExpiresAt: { type: Date, select: false },
}, { timestamps: true });

export type UserRecord = InferSchemaType<typeof userSchema>;
export const User = mongoose.models.User ?? model('User', userSchema);
