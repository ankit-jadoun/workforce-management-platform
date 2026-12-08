import mongoose, { model, Schema } from 'mongoose';

const announcementReadSchema = new Schema({
  announcementId: { type: Schema.Types.ObjectId, ref: 'Announcement', required: true },
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  readAt: { type: Date, default: Date.now, required: true },
}, { timestamps: true });

announcementReadSchema.index({ announcementId: 1, userId: 1 }, { unique: true });
export const AnnouncementRead = mongoose.models.AnnouncementRead ?? model('AnnouncementRead', announcementReadSchema);
