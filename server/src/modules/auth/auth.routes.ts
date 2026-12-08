import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import {
  authenticate,
  authorize,
  requireSameOrigin,
} from "../../middleware/auth.middleware.js";
import {
  accountStatusController,
  accountsController,
  changePasswordController,
  passwordChangeCodeController,
  currentUserController,
  loginController,
  logoutController,
  refreshController,
  revokeSessionController,
  sessionsController,
} from "./auth.controller.js";
import {
  acceptInvitationController,
  inviteController,
  resendInvitationController,
  resendVerificationController,
  verifyEmailController,
} from "./invitation.controller.js";
import {
  forgotPasswordController,
  resetPasswordController,
} from "./password.controller.js";

const router = Router();
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
});
const passwordChangeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-8",
  legacyHeaders: false,
});
const writeOrigin = requireSameOrigin;

router.post("/login", authLimiter, writeOrigin, loginController);
router.post("/logout", writeOrigin, logoutController);
router.post("/refresh", authLimiter, writeOrigin, refreshController);
router.get("/me", authenticate, currentUserController);
router.get("/sessions", authenticate, sessionsController);
router.delete(
  "/sessions/:sessionId",
  authenticate,
  writeOrigin,
  revokeSessionController,
);
router.post(
  "/password/change-code",
  authenticate,
  passwordChangeLimiter,
  writeOrigin,
  passwordChangeCodeController,
);
router.patch('/password', authenticate, passwordChangeLimiter, writeOrigin, changePasswordController);

router.post(
  "/invitations",
  authenticate,
  authorize("super_admin", "hr_manager"),
  writeOrigin,
  inviteController,
);
router.post(
  "/invitations/:userId/resend",
  authenticate,
  authorize("super_admin", "hr_manager"),
  writeOrigin,
  resendInvitationController,
);
router.post(
  "/invitations/accept",
  authLimiter,
  writeOrigin,
  acceptInvitationController,
);
router.post("/email/verify", authLimiter, writeOrigin, verifyEmailController);
router.post(
  "/email/resend-verification",
  authLimiter,
  writeOrigin,
  resendVerificationController,
);
router.post(
  "/password/forgot",
  authLimiter,
  writeOrigin,
  forgotPasswordController,
);
router.post(
  "/password/reset",
  authLimiter,
  writeOrigin,
  resetPasswordController,
);
router.patch(
  "/users/:userId/status",
  authenticate,
  authorize("super_admin", "hr_manager"),
  writeOrigin,
  accountStatusController,
);
router.get(
  "/users",
  authenticate,
  authorize("super_admin", "hr_manager"),
  accountsController,
);

export const authRouter = router;
