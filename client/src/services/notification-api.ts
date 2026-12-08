import { authRequest } from './auth-api';
import type { AuthRole } from './auth-api';

export type NotificationKind = 'leave' | 'announcement' | 'system';
export type NotificationItem = {
  id: string; kind: NotificationKind; title: string; body: string;
  link: string; readAt: string | null; createdAt: string;
};
export type Announcement = {
  id: string; title: string; body: string; audience: AuthRole[];
  authorName: string; publishedAt: string; isRead: boolean;
};

export const getNotifications = () => authRequest<{ unreadCount: number; notifications: NotificationItem[] }>('/notifications', { method: 'GET' });
export const markNotificationRead = (id: string) => authRequest<{ id: string; readAt: string }>(`/notifications/${id}/read`, { method: 'PATCH', body: {} });
export const markAllNotificationsRead = () => authRequest<{ markedRead: number }>('/notifications/read-all', { method: 'PATCH', body: {} });
export const getAnnouncements = () => authRequest<{ announcements: Announcement[] }>('/announcements', { method: 'GET' });
export const markAnnouncementRead = (id: string) => authRequest<{ id: string; read: boolean }>(`/announcements/${id}/read`, { method: 'PATCH', body: {} });
export const publishAnnouncement = (input: { title: string; body: string; audience: AuthRole[] }) =>
  authRequest<{ id: string; publishedAt: string; recipients: number }>('/announcements', { method: 'POST', body: input });
