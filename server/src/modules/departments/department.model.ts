import mongoose, { model, Schema } from 'mongoose';

const departmentSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  normalizedName: { type: String, required: true },
  description: { type: String, trim: true, maxlength: 300, default: '' },
  headEmployeeId: { type: Schema.Types.ObjectId, ref: 'Employee', default: null },
  isActive: { type: Boolean, default: true },
  isDeleted: { type: Boolean, default: false, index: true },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  updatedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });

departmentSchema.index({ normalizedName: 1 }, { unique: true, partialFilterExpression: { isDeleted: false } });
export const Department = mongoose.models.Department ?? model('Department', departmentSchema);
