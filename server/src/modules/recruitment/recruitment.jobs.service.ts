import { Types } from 'mongoose';
import type { AuthContext } from '../auth/auth.types.js';
import { AppError } from '../../utils/app-error.js';
import { JobOpening } from './job-opening.model.js';
import type { createJobSchema, updateJobSchema } from './recruitment.schemas.js';
import type { z } from 'zod';

type NewJob = z.infer<typeof createJobSchema>;
type JobUpdate = z.infer<typeof updateJobSchema>;

export async function createJobOpening(actor: AuthContext, input: NewJob) {
  const job = await JobOpening.create({ ...input, createdBy: actor.userId, updatedBy: actor.userId });
  return { id: String(job._id), title: job.title, status: job.status };
}

export async function updateJobOpening(actor: AuthContext, jobId: string, input: JobUpdate) {
  if (!Types.ObjectId.isValid(jobId)) throw new AppError(404, 'JOB_NOT_FOUND', 'Job opening not found.');
  const job = await JobOpening.findById(jobId);
  if (!job) throw new AppError(404, 'JOB_NOT_FOUND', 'Job opening not found.');
  Object.assign(job, input, { updatedBy: actor.userId });
  await job.save();
  return { id: String(job._id), status: job.status, updatedAt: job.updatedAt };
}
