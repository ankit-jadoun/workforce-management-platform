import mongoose, { model, Schema } from 'mongoose';

const correctionSchema = new Schema({
  employeeId: { type: Schema.Types.ObjectId, ref: 'Employee', required: true, index: true },
  dateKey: { type: String, required: true, index: true },
  requestedCheckInAt: { type: Date, default: null },
  requestedCheckOutAt: { type: Date, default: null },
  reason: { type: String, required: true, trim: true, maxlength: 500 },
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending', index: true },
  reviewNote: { type: String, trim: true, maxlength: 300, default: '' },
  reviewedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  reviewedAt: { type: Date, default: null },
}, { timestamps: true });

correctionSchema.index({ employeeId: 1, dateKey: 1, status: 1 });
export const AttendanceCorrection = mongoose.models.AttendanceCorrection ?? model('AttendanceCorrection', correctionSchema);
