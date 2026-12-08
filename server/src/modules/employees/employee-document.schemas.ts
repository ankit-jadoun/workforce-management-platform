import { z } from 'zod';

export const documentCategories = [
  'resume', 'identity_aadhaar', 'tax_pan', 'offer_letter', 'joining_letter',
  'experience_letter', 'employment_agreement', 'salary_slip', 'other',
] as const;
export type DocumentCategory = (typeof documentCategories)[number];

export const documentUploadSchema = z.object({ category: z.enum(documentCategories).default('other') });
export const documentCategoryQuerySchema = z.object({ category: z.enum(documentCategories).optional() });
export const documentListSchema = z.object({
  page: z.coerce.number().int().min(1).default(1), pageSize: z.coerce.number().int().min(1).max(100).default(50),
  category: z.enum(documentCategories).optional(), employeeId: z.string().optional(),
});
export const selfUploadCategories: DocumentCategory[] = ['resume', 'identity_aadhaar', 'tax_pan', 'other'];
