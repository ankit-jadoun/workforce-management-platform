import type { Request, RequestHandler } from 'express';
import { acceptInvitationSchema, inviteSchema } from './auth.schemas.js';
import type { AuthenticatedRequest } from './auth.types.js';
import { acceptInvitation, generateInvitationLink, inviteUser, revokeInvitation } from './invitation.service.js';
import { getRouteParam } from '../../utils/route-param.js';

const actor = (request: Request) => {
  const { userId, fullName, role } = (request as AuthenticatedRequest).auth;
  return { id: userId, fullName, role };
};

export const inviteController: RequestHandler = async (request, response) => {
  const result = await inviteUser(inviteSchema.parse(request.body), actor(request));
  response.status(201).json({ success: true, data: result });
};

export const generateInvitationLinkController: RequestHandler = async (request, response) => {
  const result = await generateInvitationLink(getRouteParam(request.params.userId), actor(request));
  response.status(201).json({ success: true, data: result });
};

export const revokeInvitationController: RequestHandler = async (request, response) => {
  await revokeInvitation(getRouteParam(request.params.userId), actor(request));
  response.json({ success: true, data: { message: 'Invitation revoked.' } });
};

export const acceptInvitationController: RequestHandler = async (request, response) => {
  const input = acceptInvitationSchema.parse(request.body);
  await acceptInvitation(input.token, input.email, input.password);
  response.json({ success: true, data: { message: 'Email confirmed and account activated. You can sign in now.' } });
};
