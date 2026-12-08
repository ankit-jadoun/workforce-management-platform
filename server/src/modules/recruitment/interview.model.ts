import mongoose, { model, Schema } from 'mongoose';

export const interviewTypes = ['video', 'phone', 'in_person'] as const;
export const interviewStatuses = ['scheduled', 'completed', 'cancelled'] as const;

const interviewSchema = new Schema({
  applicationId: { type: Schema.Types.ObjectId, ref: 'Application', required: true, index: true },
  scheduledAt: { type: Date, required: true },
  type: { type: String, enum: interviewTypes, required: true },
  interviewerId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  status: { type: String, enum: interviewStatuses, default: 'scheduled', required: true },
  rating: { type: Number, min: 1, max: 5, default: null },
  feedback: { type: String, trim: true, maxlength: 1500, default: '' },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  updatedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });

interviewSchema.index({ scheduledAt: 1, status: 1 });

export const Interview = mongoose.models.Interview ?? model('Interview', interviewSchema);
