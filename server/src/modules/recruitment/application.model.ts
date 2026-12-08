import mongoose, { model, Schema } from 'mongoose';
import { applicationStatuses } from './recruitment.schemas.js';

const applicationSchema = new Schema({
  candidateId: { type: Schema.Types.ObjectId, ref: 'Candidate', required: true },
  jobId: { type: Schema.Types.ObjectId, ref: 'JobOpening', required: true },
  employeeId: { type: Schema.Types.ObjectId, ref: 'Employee', default: null },
  status: { type: String, enum: applicationStatuses, default: 'applied', required: true },
  source: { type: String, trim: true, maxlength: 80, default: 'Direct' },
  notes: { type: String, trim: true, maxlength: 1500, default: '' },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  updatedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });

applicationSchema.index({ candidateId: 1, jobId: 1 }, { unique: true });
applicationSchema.index({ jobId: 1, status: 1, createdAt: -1 });

export const Application = mongoose.models.Application ?? model('Application', applicationSchema);
