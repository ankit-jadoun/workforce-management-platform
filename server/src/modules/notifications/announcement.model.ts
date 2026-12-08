import mongoose, { model, Schema } from 'mongoose';
import { userRoles } from '../auth/user.model.js';

const announcementSchema = new Schema({
  title: { type: String, required: true, trim: true, maxlength: 120 },
  body: { type: String, required: true, trim: true, maxlength: 4000 },
  audience: { type: [{ type: String, enum: userRoles }], required: true, validate: (value: string[]) => value.length > 0 },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  publishedAt: { type: Date, default: Date.now, required: true },
}, { timestamps: true });

announcementSchema.index({ audience: 1, publishedAt: -1 });
export const Announcement = mongoose.models.Announcement ?? model('Announcement', announcementSchema);
