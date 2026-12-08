import mongoose, { model, Schema } from 'mongoose';

const performanceReviewSchema = new Schema({
  employeeId: { type: Schema.Types.ObjectId, ref: 'Employee', required: true },
  period: { type: String, required: true, match: /^\d{4}-Q[1-4]$/ },
  selfRating: { type: Number, min: 1, max: 5, required: true },
  selfSummary: { type: String, trim: true, maxlength: 1200, default: '' },
  strengths: { type: String, trim: true, maxlength: 1000, default: '' },
  developmentAreas: { type: String, trim: true, maxlength: 1000, default: '' },
  managerRating: { type: Number, min: 1, max: 5, default: null },
  managerFeedback: { type: String, trim: true, maxlength: 1500, default: '' },
  developmentPlan: { type: String, trim: true, maxlength: 1200, default: '' },
  status: { type: String, enum: ['self_submitted', 'completed'], default: 'self_submitted', required: true },
  submittedAt: { type: Date, required: true },
  reviewedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  completedAt: { type: Date, default: null },
}, { timestamps: true });

performanceReviewSchema.index({ employeeId: 1, period: 1 }, { unique: true });
performanceReviewSchema.index({ status: 1, updatedAt: -1 });

export const PerformanceReview = mongoose.models.PerformanceReview ?? model('PerformanceReview', performanceReviewSchema);
