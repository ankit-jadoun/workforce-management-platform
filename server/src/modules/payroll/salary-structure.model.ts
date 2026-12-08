import mongoose, { model, Schema } from 'mongoose';

const componentSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 60 },
  kind: { type: String, enum: ['earning', 'deduction'], required: true },
  method: { type: String, enum: ['fixed', 'percent_basic'], required: true },
  amount: { type: Number, required: true, min: 0 },
}, { _id: false });

const revisionSchema = new Schema({
  effectiveFrom: { type: String, required: true },
  basicSalary: { type: Number, required: true, min: 0 },
  currency: { type: String, required: true, minlength: 3, maxlength: 3 },
  components: { type: [componentSchema], default: [] },
  changedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  changedAt: { type: Date, required: true },
}, { _id: false });

const salaryStructureSchema = new Schema({
  employeeId: { type: Schema.Types.ObjectId, ref: 'Employee', required: true, unique: true },
  effectiveFrom: { type: String, required: true },
  basicSalary: { type: Number, required: true, min: 0 },
  currency: { type: String, required: true, minlength: 3, maxlength: 3 },
  components: { type: [componentSchema], default: [] },
  history: { type: [revisionSchema], default: [] },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  updatedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true, optimisticConcurrency: true });

export const SalaryStructure = mongoose.models.SalaryStructure ?? model('SalaryStructure', salaryStructureSchema);
