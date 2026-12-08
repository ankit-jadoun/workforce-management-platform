import mongoose, { model, Schema } from 'mongoose';

export const jobStatuses = ['open', 'paused', 'closed'] as const;
export const jobTypes = ['full_time', 'part_time', 'contract', 'intern'] as const;

const jobOpeningSchema = new Schema({
  title: { type: String, required: true, trim: true, maxlength: 120 },
  department: { type: String, trim: true, maxlength: 80, default: '' },
  location: { type: String, trim: true, maxlength: 100, default: '' },
  employmentType: { type: String, enum: jobTypes, required: true },
  description: { type: String, trim: true, maxlength: 3000, default: '' },
  headcount: { type: Number, min: 1, max: 100, default: 1, required: true },
  status: { type: String, enum: jobStatuses, default: 'open', required: true },
  closingDate: { type: Date, default: null },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  updatedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });

jobOpeningSchema.index({ status: 1, createdAt: -1 });

export const JobOpening = mongoose.models.JobOpening ?? model('JobOpening', jobOpeningSchema);
