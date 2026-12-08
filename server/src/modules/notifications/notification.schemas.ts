import { z } from 'zod';
import { userRoles } from '../auth/user.model.js';

export const announcementSchema = z.object({
  title: z.string().trim().min(3).max(120).refine((value) => !/[\r\n]/.test(value), 'Keep the announcement title on one line.'),
  body: z.string().trim().min(5).max(4000),
  audience: z.array(z.enum(userRoles)).min(1).max(userRoles.length),
}).superRefine((value, context) => {
  if (new Set(value.audience).size !== value.audience.length) {
    context.addIssue({ code: 'custom', path: ['audience'], message: 'Choose each audience role only once.' });
  }
});
