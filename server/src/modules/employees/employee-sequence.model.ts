import mongoose, { model, Schema } from 'mongoose';

const sequenceSchema = new Schema({
  key: { type: String, required: true, unique: true },
  value: { type: Number, required: true, default: 0 },
});

export const EmployeeSequence = mongoose.models.EmployeeSequence ?? model('EmployeeSequence', sequenceSchema);
