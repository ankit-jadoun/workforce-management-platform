import mongoose, { model, Schema } from 'mongoose';

const candidateSchema = new Schema({
  fullName: { type: String, required: true, trim: true, maxlength: 100 },
  email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254 },
  phone: { type: String, trim: true, maxlength: 30, default: '' },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });

candidateSchema.index({ email: 1 }, { unique: true });

export const Candidate = mongoose.models.Candidate ?? model('Candidate', candidateSchema);
