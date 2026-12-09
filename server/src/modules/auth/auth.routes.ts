import { Router, type Request, type Response } from 'express';
import { rateLimit } from 'express-rate-limit';
import { authenticate, authorize, requireSameOrigin } from '../../middleware/auth.middleware.js';
import {
  accountStatusController, accountsController, changePasswordController,
  currentUserController, loginController, logoutController, refreshController,
  revokeSessionController, sessionsController,
} from './auth.controller.js';
import {
  acceptInvitationController, generateInvitationLinkController,
  inviteController, revokeInvitationController,
} from './invitation.controller.js';

const router = Router();
const rateLimitHandler = (message: string) => (_request: Request, response: Response) => {
  response.status(429).json({
    success: false,
    error: { code: 'RATE_LIMITED', message },
  });
};
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: 'draft-8', legacyHeaders: false,
  handler: rateLimitHandler('Too many requests. Please wait up to 15 minutes before trying again.'),
});
const passwordChangeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 5, standardHeaders: 'draft-8', legacyHeaders: false,
  handler: rateLimitHandler('Too many password requests. Please wait up to 15 minutes before trying again.'),
});
const invitationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 20, standardHeaders: 'draft-8', legacyHeaders: false,
  handler: rateLimitHandler('Too many invitation requests. Please wait up to 15 minutes before trying again.'),
});
const writeOrigin = requireSameOrigin;

router.post('/login', authLimiter, writeOrigin, loginController);
router.post('/logout', writeOrigin, logoutController);
router.post('/refresh', authLimiter, writeOrigin, refreshController);
router.get('/me', authenticate, currentUserController);
router.get('/sessions', authenticate, sessionsController);
router.delete('/sessions/:sessionId', authenticate, writeOrigin, revokeSessionController);
router.patch('/password', authenticate, passwordChangeLimiter, writeOrigin, changePasswordController);

router.post('/invitations', authenticate, authorize('super_admin', 'hr_manager'), invitationLimiter, writeOrigin, inviteController);
router.post('/invitations/:userId/link', authenticate, authorize('super_admin', 'hr_manager'), invitationLimiter, writeOrigin, generateInvitationLinkController);
router.delete('/invitations/:userId', authenticate, authorize('super_admin', 'hr_manager'), invitationLimiter, writeOrigin, revokeInvitationController);
router.post('/invitations/accept', authLimiter, writeOrigin, acceptInvitationController);
router.patch('/users/:userId/status', authenticate, authorize('super_admin', 'hr_manager'), writeOrigin, accountStatusController);
router.get('/users', authenticate, authorize('super_admin', 'hr_manager'), accountsController);

export const authRouter = router;
