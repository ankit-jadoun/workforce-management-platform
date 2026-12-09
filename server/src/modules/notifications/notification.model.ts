import mongoose, { model, Schema } from 'mongoose';

export const notificationKinds = ['leave', 'announcement', 'system'] as const;

const notificationSchema = new Schema({
  recipientId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  announcementId: { type: Schema.Types.ObjectId, ref: 'Announcement', default: null },
  kind: { type: String, enum: notificationKinds, required: true },
  title: { type: String, required: true, trim: true, maxlength: 120 },
  body: { type: String, required: true, trim: true, maxlength: 500 },
  link: { type: String, required: true, default: '/dashboard' },
  readAt: { type: Date, default: null },
}, { timestamps: true });

notificationSchema.index({ recipientId: 1, createdAt: -1 });
notificationSchema.index({ recipientId: 1, readAt: 1 });
export const Notification = mongoose.models.Notification ?? model('Notification', notificationSchema);
