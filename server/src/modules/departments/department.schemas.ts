import { z } from 'zod';

const text = (max: number) => z.string().trim().max(max).optional().default('');
const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Choose a valid record.');

export const createDepartmentSchema = z.object({
  name: z.string().trim().min(2).max(80), description: text(300),
});
export const updateDepartmentSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(), description: text(300).optional(),
  headEmployeeId: objectId.nullable().optional(),
});
export const createDesignationSchema = z.object({
  name: z.string().trim().min(2).max(80), description: text(300),
});
export const updateDesignationSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(), description: text(300).optional(),
});
export const assignmentSchema = z.object({ employeeId: objectId, designationId: objectId.nullable().optional() });
