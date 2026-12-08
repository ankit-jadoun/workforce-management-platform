import type { RequestHandler } from 'express';
import type { AuthenticatedRequest } from '../auth/auth.types.js';
import { getRouteParam } from '../../utils/route-param.js';
import { announcementSchema } from './notification.schemas.js';
import { publishAnnouncement } from './announcement.service.js';
import {
  listAnnouncements, listNotifications, markAllNotificationsRead,
  markAnnouncementRead, markNotificationRead,
} from './notification.query.js';

const actor = (request: Parameters<RequestHandler>[0]) => (request as AuthenticatedRequest).auth;

export const listNotificationsController: RequestHandler = async (request, response) => {
  response.json({ success: true, data: await listNotifications(actor(request)) });
};

export const markNotificationReadController: RequestHandler = async (request, response) => {
  response.json({ success: true, data: await markNotificationRead(actor(request), getRouteParam(request.params.notificationId)) });
};

export const markAllNotificationsReadController: RequestHandler = async (request, response) => {
  response.json({ success: true, data: await markAllNotificationsRead(actor(request)) });
};

export const listAnnouncementsController: RequestHandler = async (request, response) => {
  response.json({ success: true, data: { announcements: await listAnnouncements(actor(request)) } });
};

export const markAnnouncementReadController: RequestHandler = async (request, response) => {
  response.json({ success: true, data: await markAnnouncementRead(actor(request), getRouteParam(request.params.announcementId)) });
};

export const publishAnnouncementController: RequestHandler = async (request, response) => {
  const input = announcementSchema.parse(request.body);
  response.status(201).json({ success: true, data: await publishAnnouncement(actor(request), input) });
};
