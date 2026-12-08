import { Types } from 'mongoose';
import { sendNotificationEmail } from '../../services/mailer.service.js';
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
  const users = await User.find({ _id: { $in: recipientIds }, isActive: true, emailVerifiedAt: { $ne: null } }).select('_id email').lean();
  if (!users.length) return 0;
  const records = await Notification.insertMany(users.map((user) => ({
    recipientId: user._id, createdBy: input.createdBy ?? null, announcementId: input.announcementId ?? null,
    kind: input.kind, title: input.title, body: input.body, link: input.link,
  })), { ordered: false });
  const usersById = new Map(users.map((user) => [String(user._id), user]));
  for (let offset = 0; offset < records.length; offset += 15) {
    const batch = records.slice(offset, offset + 15);
    await Promise.all(batch.map(async (record) => {
      const user = usersById.get(String(record.recipientId));
      if (!user) return;
    emitNotification(String(user._id), {
      id: String(record._id), kind: record.kind, title: record.title, body: record.body,
      link: record.link, readAt: null, createdAt: record.createdAt.toISOString(),
    });
    let emailState: 'sent' | 'unavailable' | 'failed' = 'unavailable';
    try { emailState = await sendNotificationEmail({ to: user.email, subject: input.title, body: input.body, link: input.link }); }
    catch (error) { emailState = 'failed'; console.error('Notification email delivery failed.', error); }
      try { await Notification.updateOne({ _id: record._id }, { $set: { emailState } }); }
      catch (error) { console.error('Notification delivery state could not be saved.', error); }
    }));
  }
  return records.length;
}
