import type { RequestHandler } from 'express';
import { emailSchema, resetPasswordSchema } from './auth.schemas.js';
import { requestPasswordReset, resetPassword } from './password.service.js';

export const forgotPasswordController: RequestHandler = async (request, response) => {
  const { email } = emailSchema.parse(request.body);
  const message = await requestPasswordReset(email);
  response.json({ success: true, data: { message } });
};

export const resetPasswordController: RequestHandler = async (request, response) => {
  const input = resetPasswordSchema.parse(request.body);
  await resetPassword(input.token, input.password);
  response.json({ success: true, data: { message: 'Password reset. You can now sign in.' } });
};
