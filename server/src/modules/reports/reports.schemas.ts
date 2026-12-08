import { z } from 'zod';

export const reportQuerySchema = z.object({ months: z.coerce.number().int().min(3).max(12).default(6) });
export const reportExportQuerySchema = reportQuerySchema.extend({ format: z.enum(['csv', 'xlsx', 'pdf']) });
