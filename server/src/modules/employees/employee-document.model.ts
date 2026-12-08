import mongoose, { model, Schema } from 'mongoose';
import { documentCategories } from './employee-document.schemas.js';

export const documentStorageProviders = ['local', 'cloudinary'] as const;

const documentSchema = new Schema({
  employeeId: { type: Schema.Types.ObjectId, ref: 'Employee', required: true, index: true },
  originalName: { type: String, required: true, maxlength: 120 },
  category: { type: String, enum: documentCategories, default: 'other', required: true },
  storageProvider: { type: String, enum: documentStorageProviders, default: 'local', required: true },
  storageKey: { type: String, required: true, unique: true },
  mimeType: { type: String, required: true, enum: ['application/pdf', 'image/jpeg', 'image/png'] },
  size: { type: Number, required: true, max: 5 * 1024 * 1024 },
  uploadedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: { createdAt: true, updatedAt: false } });

documentSchema.index({ employeeId: 1, category: 1, createdAt: -1 });

export const EmployeeDocument = mongoose.models.EmployeeDocument ?? model('EmployeeDocument', documentSchema);
