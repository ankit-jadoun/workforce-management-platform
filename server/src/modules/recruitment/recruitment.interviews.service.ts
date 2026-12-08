import { Types } from 'mongoose';
import type { AuthContext } from '../auth/auth.types.js';
import { AppError } from '../../utils/app-error.js';
import { User } from '../auth/user.model.js';
import { Application } from './application.model.js';
import { Interview } from './interview.model.js';
import type { createInterviewSchema, updateInterviewSchema } from './recruitment.schemas.js';
import type { z } from 'zod';

type NewInterview = z.infer<typeof createInterviewSchema>;
type InterviewUpdate = z.infer<typeof updateInterviewSchema>;

export async function scheduleInterview(actor: AuthContext, applicationId: string, input: NewInterview) {
  if (!Types.ObjectId.isValid(applicationId)) throw new AppError(404, 'APPLICATION_NOT_FOUND', 'Application not found.');
  const application = await Application.findById(applicationId);
  if (!application || ['rejected', 'withdrawn', 'hired'].includes(application.status)) {
    throw new AppError(404, 'APPLICATION_NOT_FOUND', 'An active application is required to schedule an interview.');
  }
  if (input.interviewerId) {
    const interviewer = await User.findOne({ _id: input.interviewerId, isActive: true, emailVerifiedAt: { $ne: null } }).select('_id');
    if (!interviewer) throw new AppError(400, 'INTERVIEWER_UNAVAILABLE', 'Choose an active, verified workspace user.');
  }
  const interview = await Interview.create({ ...input, applicationId: application._id, createdBy: actor.userId, updatedBy: actor.userId });
  application.status = 'interview'; application.updatedBy = new Types.ObjectId(actor.userId);
  await application.save();
  return { id: String(interview._id), scheduledAt: interview.scheduledAt, status: interview.status };
}

export async function updateInterview(actor: AuthContext, interviewId: string, input: InterviewUpdate) {
  if (!Types.ObjectId.isValid(interviewId)) throw new AppError(404, 'INTERVIEW_NOT_FOUND', 'Interview not found.');
  const interview = await Interview.findById(interviewId);
  if (!interview) throw new AppError(404, 'INTERVIEW_NOT_FOUND', 'Interview not found.');
  if (interview.status === 'cancelled') throw new AppError(409, 'INTERVIEW_CANCELLED', 'Cancelled interviews cannot be edited.');
  Object.assign(interview, input, { updatedBy: actor.userId });
  await interview.save();
  return { id: String(interview._id), status: interview.status, updatedAt: interview.updatedAt };
}
