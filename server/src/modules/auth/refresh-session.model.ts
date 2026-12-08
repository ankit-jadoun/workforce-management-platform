import mongoose, { model, Schema, type InferSchemaType } from 'mongoose';

const refreshSessionSchema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  tokenHash: { type: String, required: true, unique: true, select: false },
  userAgent: { type: String, maxlength: 500, default: '' },
  expiresAt: { type: Date, required: true },
  revokedAt: { type: Date, default: null },
  lastUsedAt: { type: Date, default: Date.now },
}, { timestamps: true });

refreshSessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
export type RefreshSessionRecord = InferSchemaType<typeof refreshSessionSchema>;
export const RefreshSession = mongoose.models.RefreshSession ?? model('RefreshSession', refreshSessionSchema);
