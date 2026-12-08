import { Router } from 'express';
import { authenticate, authorize, requireSameOrigin } from '../../middleware/auth.middleware.js';
import {
  listAnnouncementsController, listNotificationsController, markAllNotificationsReadController,
  markAnnouncementReadController, markNotificationReadController, publishAnnouncementController,
} from './notification.controller.js';

export const notificationRouter = Router();
notificationRouter.use(authenticate);
notificationRouter.get('/notifications', listNotificationsController);
notificationRouter.patch('/notifications/read-all', requireSameOrigin, markAllNotificationsReadController);
notificationRouter.patch('/notifications/:notificationId/read', requireSameOrigin, markNotificationReadController);
notificationRouter.get('/announcements', listAnnouncementsController);
notificationRouter.post('/announcements', authorize('super_admin', 'hr_manager'), requireSameOrigin, publishAnnouncementController);
notificationRouter.patch('/announcements/:announcementId/read', requireSameOrigin, markAnnouncementReadController);
