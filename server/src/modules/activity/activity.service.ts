import { Types } from 'mongoose';
import { ActivityEvent, type ActivityType } from './activity.model.js';
import type { UserRole } from '../auth/user.model.js';

export type ActivityPerson = { id?: string; fullName: string; role: UserRole };

export async function recordActivity(
  type: ActivityType, actor: ActivityPerson, subject?: ActivityPerson,
): Promise<void> {
  try {
    await ActivityEvent.create({
      type,
      actorId: actor.id && Types.ObjectId.isValid(actor.id) ? actor.id : undefined,
      actorName: actor.fullName,
      actorRole: actor.role,
      subjectId: subject?.id && Types.ObjectId.isValid(subject.id) ? subject.id : undefined,
      subjectName: subject?.fullName,
      subjectRole: subject?.role,
    });
  } catch (error) {
    console.error('Could not record workspace activity:', error);
  }
}
