import mongoose, { model, Schema } from 'mongoose';

const amounts = () => ({
  casual: { type: Number, min: 0, default: 0 },
  sick: { type: Number, min: 0, default: 0 },
  earned: { type: Number, min: 0, default: 0 },
  unpaid: { type: Number, min: 0, default: 0 },
});

const leaveBalanceSchema = new Schema({
  employeeId: { type: Schema.Types.ObjectId, ref: 'Employee', required: true },
  year: { type: Number, required: true, min: 2020, max: 2100 },
  entitledDays: { type: new Schema(amounts(), { _id: false }), default: () => ({}) },
  usedDays: { type: new Schema(amounts(), { _id: false }), default: () => ({}) },
  updatedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });

leaveBalanceSchema.index({ employeeId: 1, year: 1 }, { unique: true });
export const LeaveBalance = mongoose.models.LeaveBalance ?? model('LeaveBalance', leaveBalanceSchema);
