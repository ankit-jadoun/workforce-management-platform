import { Types } from 'mongoose';
import { AppError } from '../../utils/app-error.js';
import type { AuthContext } from '../auth/auth.types.js';
import { User } from '../auth/user.model.js';
import { Announcement } from './announcement.model.js';
import { dispatchNotifications } from './notification.service.js';

export async function publishAnnouncement(actor: AuthContext, input: { title: string; body: string; audience: string[] }) {
  if (!['super_admin', 'hr_manager'].includes(actor.role)) throw new AppError(403, 'FORBIDDEN', 'Only HR Managers and Super Admins can publish announcements.');
  const announcement = await Announcement.create({ ...input, createdBy: new Types.ObjectId(actor.userId), publishedAt: new Date() });
  const recipients = await User.find({ role: { $in: input.audience }, _id: { $ne: actor.userId }, isActive: true, emailVerifiedAt: { $ne: null } })
    .select('_id').limit(5000).lean();
  try {
    await dispatchNotifications({ recipientIds: recipients.map((user) => String(user._id)), createdBy: actor.userId,
      announcementId: String(announcement._id), kind: 'announcement', title: announcement.title,
      body: announcement.body.slice(0, 500), link: '/announcements' });
  } catch (error) { console.error('Announcement notifications could not be dispatched.', error); }
  return { id: String(announcement._id), publishedAt: announcement.publishedAt.toISOString(), recipients: recipients.length };
}
