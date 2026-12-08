import mongoose, { model, Schema } from 'mongoose';

const payrollComponentSchema = new Schema({
  name: { type: String, required: true },
  kind: { type: String, enum: ['earning', 'deduction'], required: true },
  method: { type: String, enum: ['fixed', 'percent_basic'], required: true },
  rate: { type: Number, required: true, min: 0 },
  amount: { type: Number, required: true, min: 0 },
}, { _id: false });

const payrollItemSchema = new Schema({
  employeeId: { type: Schema.Types.ObjectId, ref: 'Employee', required: true },
  employeeCode: { type: String, required: true },
  employeeName: { type: String, required: true },
  department: { type: String, default: '' },
  effectiveFrom: { type: String, required: true },
  basicSalary: { type: Number, required: true, min: 0 },
  currency: { type: String, required: true },
  components: { type: [payrollComponentSchema], default: [] },
  grossSalary: { type: Number, required: true, min: 0 },
  deductions: { type: Number, required: true, min: 0 },
  netSalary: { type: Number, required: true, min: 0 },
}, { _id: false });

const payrollRunSchema = new Schema({
  month: { type: String, required: true, match: /^\d{4}-(0[1-9]|1[0-2])$/ },
  generatedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  generatedAt: { type: Date, required: true, default: Date.now },
  items: { type: [payrollItemSchema], default: [] },
  skippedEmployeeCount: { type: Number, required: true, min: 0, default: 0 },
}, { timestamps: true });

payrollRunSchema.index({ month: 1 }, { unique: true });
payrollRunSchema.index({ 'items.employeeId': 1, month: -1 });
export const PayrollRun = mongoose.models.PayrollRun ?? model('PayrollRun', payrollRunSchema);
