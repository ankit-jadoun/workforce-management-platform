import { Types } from 'mongoose';
import { User } from '../auth/user.model.js';
import { Notification } from './notification.model.js';
import { emitNotification } from '../../realtime/socket.js';

type NotificationInput = {
  recipientIds: string[]; createdBy?: string; announcementId?: string; kind: 'leave' | 'announcement' | 'system';
  title: string; body: string; link: string;
};

export async function dispatchNotifications(input: NotificationInput) {
  const recipientIds = [...new Set(input.recipientIds)].filter(Types.ObjectId.isValid);
  if (!recipientIds.length) return 0;
  const users = await User.find({ _id: { $in: recipientIds }, isActive: true }).select('_id').lean();
  if (!users.length) return 0;
  const records = await Notification.insertMany(users.map((user) => ({
    recipientId: user._id, createdBy: input.createdBy ?? null, announcementId: input.announcementId ?? null,
    kind: input.kind, title: input.title, body: input.body, link: input.link,
  })), { ordered: false });

  for (const record of records) {
    emitNotification(String(record.recipientId), {
      id: String(record._id), kind: record.kind, title: record.title, body: record.body,
      link: record.link, readAt: null, createdAt: record.createdAt.toISOString(),
    });
  }
  return records.length;
}
