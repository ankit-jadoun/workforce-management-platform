import { Types } from 'mongoose';
import { AppError } from '../../utils/app-error.js';
import type { AuthContext } from '../auth/auth.types.js';
import { Announcement } from './announcement.model.js';
import { AnnouncementRead } from './announcement-read.model.js';
import { Notification } from './notification.model.js';

export async function listNotifications(actor: AuthContext) {
  const filter = { recipientId: actor.userId };
  const [records, unreadCount] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).limit(40).lean(),
    Notification.countDocuments({ ...filter, readAt: null }),
  ]);
  return { unreadCount, notifications: records.map((record) => ({
    id: String(record._id), kind: record.kind, title: record.title, body: record.body,
    link: record.link, readAt: record.readAt?.toISOString() ?? null, createdAt: record.createdAt.toISOString(),
  })) };
}

export async function markNotificationRead(actor: AuthContext, id: string) {
  if (!Types.ObjectId.isValid(id)) throw new AppError(404, 'NOTIFICATION_NOT_FOUND', 'Notification not found.');
  const record = await Notification.findOneAndUpdate({ _id: id, recipientId: actor.userId }, { $set: { readAt: new Date() } }, { returnDocument: 'after' });
  if (!record) throw new AppError(404, 'NOTIFICATION_NOT_FOUND', 'Notification not found.');
  return { id: String(record._id), readAt: record.readAt?.toISOString() ?? null };
}

export async function markAllNotificationsRead(actor: AuthContext) {
  const result = await Notification.updateMany({ recipientId: actor.userId, readAt: null }, { $set: { readAt: new Date() } });
  return { markedRead: result.modifiedCount };
}

export async function listAnnouncements(actor: AuthContext) {
  const announcements = await Announcement.find({ audience: actor.role }).populate('createdBy', 'fullName')
    .sort({ publishedAt: -1 }).limit(100).lean();
  const ids = announcements.map((item) => item._id);
  const reads = await AnnouncementRead.find({ userId: actor.userId, announcementId: { $in: ids } }).select('announcementId').lean();
  const readIds = new Set(reads.map((item) => String(item.announcementId)));
  return announcements.map((item) => ({
    id: String(item._id), title: item.title, body: item.body, audience: item.audience,
    authorName: typeof item.createdBy === 'object' && 'fullName' in item.createdBy ? item.createdBy.fullName : 'Workforce team',
    publishedAt: item.publishedAt.toISOString(), isRead: readIds.has(String(item._id)),
  }));
}

export async function markAnnouncementRead(actor: AuthContext, id: string) {
  if (!Types.ObjectId.isValid(id)) throw new AppError(404, 'ANNOUNCEMENT_NOT_FOUND', 'Announcement not found.');
  const visible = await Announcement.exists({ _id: id, audience: actor.role });
  if (!visible) throw new AppError(404, 'ANNOUNCEMENT_NOT_FOUND', 'Announcement not found.');
  try {
    await AnnouncementRead.updateOne({ announcementId: id, userId: actor.userId }, {
      $setOnInsert: { announcementId: id, userId: actor.userId, readAt: new Date() },
    }, { upsert: true });
  } catch (error) {
    if ((error as { code?: number }).code !== 11000) throw error;
  }
  return { id, read: true };
}
