import type { RequestHandler } from 'express';
import { acceptInvitationSchema, emailSchema, inviteSchema, tokenSchema } from './auth.schemas.js';
import type { AuthenticatedRequest } from './auth.types.js';
import { acceptInvitation, inviteUser, resendInvitation, resendVerification, verifyEmail } from './invitation.service.js';
import { getRouteParam } from '../../utils/route-param.js';

export const inviteController: RequestHandler = async (request, response) => {
  const input = inviteSchema.parse(request.body);
  const actor = (request as AuthenticatedRequest).auth;
  const result = await inviteUser(input, { id: actor.userId, fullName: actor.fullName, role: actor.role });
  response.status(201).json({ success: true, data: result });
};

export const resendInvitationController: RequestHandler = async (request, response) => {
  const actor = (request as AuthenticatedRequest).auth;
  await resendInvitation(getRouteParam(request.params.userId), {
    id: actor.userId, fullName: actor.fullName, role: actor.role,
  });
  response.json({ success: true, data: { message: 'Invitation sent.' } });
};

export const acceptInvitationController: RequestHandler = async (request, response) => {
  const input = acceptInvitationSchema.parse(request.body);
  await acceptInvitation(input.token, input.password);
  response.json({ success: true, data: { message: 'Check your email to verify and activate your account.' } });
};

export const verifyEmailController: RequestHandler = async (request, response) => {
  const input = tokenSchema.parse(request.body);
  await verifyEmail(input.token);
  response.json({ success: true, data: { message: 'Email verified. You can now sign in.' } });
};

export const resendVerificationController: RequestHandler = async (request, response) => {
  const input = emailSchema.parse(request.body);
  await resendVerification(input.email);
  response.json({ success: true, data: { message: 'If an account is waiting for verification, a link will be sent.' } });
};
