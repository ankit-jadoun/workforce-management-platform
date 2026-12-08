import mongoose, { model, Schema } from 'mongoose';

export const attendanceStatuses = ['present', 'late', 'half_day', 'absent'] as const;
const attendanceSchema = new Schema({
  employeeId: { type: Schema.Types.ObjectId, ref: 'Employee', required: true },
  dateKey: { type: String, required: true },
  checkInAt: { type: Date, default: null },
  checkOutAt: { type: Date, default: null },
  workedMinutes: { type: Number, default: 0, min: 0 },
  lateMinutes: { type: Number, default: 0, min: 0 },
  earlyLeaveMinutes: { type: Number, default: 0, min: 0 },
  status: { type: String, enum: attendanceStatuses, required: true },
  note: { type: String, trim: true, maxlength: 240, default: '' },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  updatedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });

attendanceSchema.index({ employeeId: 1, dateKey: 1 }, { unique: true });
attendanceSchema.index({ dateKey: 1, status: 1 });
export const Attendance = mongoose.models.Attendance ?? model('Attendance', attendanceSchema);
