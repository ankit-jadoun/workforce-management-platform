import mongoose, { model, Schema } from 'mongoose';

export const goalCategories = ['delivery', 'quality', 'growth', 'collaboration', 'leadership', 'other'] as const;
export const goalStatuses = ['not_started', 'in_progress', 'at_risk', 'completed', 'paused'] as const;

const kpiSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  target: { type: Number, required: true },
  actual: { type: Number, default: 0, required: true },
  unit: { type: String, trim: true, maxlength: 20, default: '' },
}, { _id: true });

const performanceGoalSchema = new Schema({
  employeeId: { type: Schema.Types.ObjectId, ref: 'Employee', required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 120 },
  description: { type: String, trim: true, maxlength: 800, default: '' },
  category: { type: String, enum: goalCategories, default: 'delivery', required: true },
  startDate: { type: Date, required: true },
  targetDate: { type: Date, required: true },
  status: { type: String, enum: goalStatuses, default: 'not_started', required: true },
  progress: { type: Number, min: 0, max: 100, default: 0, required: true },
  kpis: { type: [kpiSchema], default: [] },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  updatedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });

performanceGoalSchema.index({ employeeId: 1, targetDate: 1, status: 1 });

export const PerformanceGoal = mongoose.models.PerformanceGoal ?? model('PerformanceGoal', performanceGoalSchema);
