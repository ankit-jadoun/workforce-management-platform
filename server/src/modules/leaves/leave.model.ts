import mongoose, { model, Schema } from 'mongoose';

export const leaveTypes = ['casual', 'sick', 'earned', 'unpaid'] as const;
export const paidLeaveTypes = ['casual', 'sick', 'earned'] as const;
export const leaveStatuses = ['pending', 'approved', 'rejected', 'cancelled'] as const;

const leaveRequestSchema = new Schema({
  employeeId: { type: Schema.Types.ObjectId, ref: 'Employee', required: true },
  leaveType: { type: String, enum: leaveTypes, required: true },
  startDate: { type: String, required: true },
  endDate: { type: String, required: true },
  calendarDays: { type: Number, required: true, min: 1 },
  reason: { type: String, trim: true, required: true, maxlength: 600 },
  status: { type: String, enum: leaveStatuses, default: 'pending', required: true },
  reviewNote: { type: String, trim: true, maxlength: 400, default: '' },
  reviewedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  reviewedAt: { type: Date, default: null },
}, { timestamps: true });

leaveRequestSchema.index({ employeeId: 1, startDate: 1, endDate: 1, status: 1 });
leaveRequestSchema.index({ status: 1, createdAt: -1 });

export const LeaveRequest = mongoose.models.LeaveRequest ?? model('LeaveRequest', leaveRequestSchema);
