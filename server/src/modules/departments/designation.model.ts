import mongoose, { model, Schema } from 'mongoose';

const designationSchema = new Schema({
  departmentId: { type: Schema.Types.ObjectId, ref: 'Department', required: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 80 },
  normalizedName: { type: String, required: true },
  description: { type: String, trim: true, maxlength: 300, default: '' },
  isDeleted: { type: Boolean, default: false },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  updatedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });

designationSchema.index({ departmentId: 1, normalizedName: 1 }, { unique: true, partialFilterExpression: { isDeleted: false } });
export const Designation = mongoose.models.Designation ?? model('Designation', designationSchema);
