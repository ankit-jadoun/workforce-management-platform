import mongoose, { model, Schema } from 'mongoose';
import { userRoles } from '../auth/user.model.js';

export const activityTypes = [
  'signed_in', 'invited', 'invitation_accepted', 'invitation_revoked', 'password_reset_link_created', 'password_reset',
  'account_activated', 'account_deactivated',
  'employee_created', 'employee_updated', 'employee_archived', 'employee_status_changed',
] as const;

const activitySchema = new Schema({
  type: { type: String, enum: activityTypes, required: true },
  actorId: { type: Schema.Types.ObjectId, ref: 'User' },
  actorName: { type: String, required: true, maxlength: 80 },
  actorRole: { type: String, enum: userRoles, required: true },
  subjectId: { type: Schema.Types.ObjectId, ref: 'User' },
  subjectName: { type: String, maxlength: 80 },
  subjectRole: { type: String, enum: userRoles },
}, { timestamps: { createdAt: true, updatedAt: false } });

activitySchema.index({ createdAt: -1 });
activitySchema.index({ actorId: 1, createdAt: -1 });
activitySchema.index({ subjectId: 1, createdAt: -1 });

export type ActivityType = (typeof activityTypes)[number];
export const ActivityEvent = mongoose.models.ActivityEvent ?? model('ActivityEvent', activitySchema);
