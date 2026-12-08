import { z } from 'zod';
import { employmentStatuses, employmentTypes, genderOptions } from './employee.model.js';

const emptyToUndefined = (value: unknown) => value === '' ? undefined : value;
const optionalText = (max: number) => z.preprocess(emptyToUndefined, z.string().trim().max(max).optional());
const optionalDate = z.preprocess(emptyToUndefined, z.coerce.date().optional());
const optionalAmount = z.preprocess(emptyToUndefined, z.coerce.number().nonnegative().optional());

const profileFields = {
  fullName: z.string().trim().min(2).max(80),
  email: z.email().trim().toLowerCase(),
  phone: optionalText(30),
  dateOfBirth: optionalDate,
  gender: z.preprocess(emptyToUndefined, z.enum(genderOptions).optional()),
  address: optionalText(400),
  emergencyContactName: optionalText(80),
  emergencyContactRelationship: optionalText(60),
  emergencyContactPhone: optionalText(30),
  department: optionalText(80),
  designation: optionalText(80),
  reportingManagerId: optionalText(40),
  joiningDate: z.coerce.date(),
  employmentType: z.enum(employmentTypes),
  employmentStatus: z.enum(employmentStatuses),
  workLocation: optionalText(100),
  salaryAmount: optionalAmount,
  salaryCurrency: z.preprocess(emptyToUndefined, z.string().trim().length(3).default('INR')),
};

export const createEmployeeSchema = z.object(profileFields);
export const updateEmployeeSchema = z.object({
  ...profileFields,
  joiningDate: optionalDate,
  employmentType: z.enum(employmentTypes).optional(),
  employmentStatus: z.enum(employmentStatuses).optional(),
}).partial();
export const employeeStatusSchema = z.object({ employmentStatus: z.enum(employmentStatuses) });

export const employeeListSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: optionalText(100),
  department: optionalText(80),
  designation: optionalText(80),
  workLocation: optionalText(100),
  employmentType: z.enum(employmentTypes).optional(),
  employmentStatus: z.enum(employmentStatuses).optional(),
  sortBy: z.enum(['fullName', 'employeeId', 'joiningDate', 'createdAt']).default('fullName'),
  sortOrder: z.enum(['asc', 'desc']).default('asc'),
  includeArchived: z.preprocess((value) => value === 'true', z.boolean().default(false)),
});
