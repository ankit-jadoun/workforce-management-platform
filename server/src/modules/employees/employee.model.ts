import mongoose, { model, Schema, type InferSchemaType } from 'mongoose';

export const employmentTypes = ['full_time', 'part_time', 'contract', 'intern'] as const;
export const employmentStatuses = ['active', 'inactive', 'on_leave', 'probation', 'terminated'] as const;
export const genderOptions = ['female', 'male', 'non_binary', 'prefer_not_to_say'] as const;

const employeeSchema = new Schema({
  employeeId: { type: String, required: true, unique: true, trim: true },
  userId: { type: Schema.Types.ObjectId, ref: 'User', unique: true, sparse: true },
  recruitmentApplicationId: { type: Schema.Types.ObjectId, ref: 'Application', unique: true, sparse: true },
  fullName: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, required: true, trim: true, lowercase: true, unique: true },
  phone: { type: String, trim: true, maxlength: 30 },
  dateOfBirth: { type: Date },
  gender: { type: String, enum: genderOptions },
  address: { type: String, trim: true, maxlength: 400 },
  emergencyContactName: { type: String, trim: true, maxlength: 80 },
  emergencyContactRelationship: { type: String, trim: true, maxlength: 60 },
  emergencyContactPhone: { type: String, trim: true, maxlength: 30 },
  department: { type: String, trim: true, maxlength: 80 },
  designation: { type: String, trim: true, maxlength: 80 },
  departmentId: { type: Schema.Types.ObjectId, ref: 'Department', index: true },
  designationId: { type: Schema.Types.ObjectId, ref: 'Designation', index: true },
  reportingManagerId: { type: Schema.Types.ObjectId, ref: 'Employee' },
  joiningDate: { type: Date, required: true },
  employmentType: { type: String, enum: employmentTypes, required: true },
  workLocation: { type: String, trim: true, maxlength: 100 },
  employmentStatus: { type: String, enum: employmentStatuses, default: 'active', required: true },
  salaryAmount: { type: Number, min: 0 },
  salaryCurrency: { type: String, uppercase: true, minlength: 3, maxlength: 3, default: 'INR' },
  profilePhotoKey: { type: String, select: false },
  profilePhotoStorageProvider: { type: String, enum: ['local', 'cloudinary'], default: 'local', select: false },
  profilePhotoMime: { type: String, select: false },
  isDeleted: { type: Boolean, default: false, index: true },
  deletedAt: { type: Date, default: null },
  createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  updatedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
}, { timestamps: true });

employeeSchema.index({ reportingManagerId: 1, isDeleted: 1 });
employeeSchema.index({ department: 1, designation: 1, isDeleted: 1 });
employeeSchema.index({ employmentStatus: 1, createdAt: -1 });

export type EmployeeRecord = InferSchemaType<typeof employeeSchema>;
export const Employee = mongoose.models.Employee ?? model('Employee', employeeSchema);
